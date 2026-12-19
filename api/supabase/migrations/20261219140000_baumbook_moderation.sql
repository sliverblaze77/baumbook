-- Baumbook: Moderation angepinnter Nachrichten (Konzept F14, Kommentare meldbar aus F10)
--
-- Rollen stehen in einer eigenen Tabelle, nicht in profiles, weil Nutzer:innen
-- ihr Profil selbst ändern dürfen. Vergeben werden sie per SQL (service_role):
--   insert into public.user_role (user_id, rolle) values ('<uuid>', 'moderation');

CREATE TABLE public.user_role (
	user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
	rolle text NOT NULL CHECK (rolle IN ('moderation', 'redaktion', 'admin')),
	created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.user_role ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Eigene Rolle lesbar" ON public.user_role
	FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.ist_moderation()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
	SELECT EXISTS (
		SELECT 1 FROM public.user_role
		WHERE user_id = auth.uid() AND rolle IN ('moderation', 'admin')
	)
$$;
GRANT EXECUTE ON FUNCTION public.ist_moderation() TO anon, authenticated;

-- Gesperrte Konten dürfen nichts mehr pinnen.
CREATE TABLE public.user_sperre (
	user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
	grund text,
	gesperrt_von uuid REFERENCES auth.users (id) ON DELETE SET NULL,
	created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.user_sperre ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Moderation sieht Sperren" ON public.user_sperre
	FOR SELECT TO authenticated USING (public.ist_moderation());

-- Meldungen von Nachrichten. Ab zwei offenen Meldungen ist eine Nachricht bis zur Prüfung ausgeblendet.
CREATE TABLE public.report (
	id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	comment_id bigint NOT NULL REFERENCES public.comment (id) ON DELETE CASCADE,
	user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
	grund text CHECK (grund IS NULL OR char_length(grund) <= 300),
	created_at timestamptz NOT NULL DEFAULT now(),
	erledigt_am timestamptz,
	UNIQUE (comment_id, user_id)
);
CREATE INDEX report_offen_idx ON public.report (comment_id) WHERE erledigt_am IS NULL;
ALTER TABLE public.report ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Angemeldete melden Nachrichten" ON public.report
	FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND erledigt_am IS NULL);
CREATE POLICY "Eigene Meldungen und Moderation lesen" ON public.report
	FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.ist_moderation());

CREATE OR REPLACE FUNCTION public.offene_meldungen(p_comment_id bigint)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
	SELECT count(*)::int FROM public.report WHERE comment_id = p_comment_id AND erledigt_am IS NULL
$$;

-- Protokoll jeder Moderationsentscheidung
CREATE TABLE public.moderation_action (
	id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	comment_id bigint REFERENCES public.comment (id) ON DELETE SET NULL,
	betroffen_user_id uuid REFERENCES auth.users (id) ON DELETE SET NULL,
	aktion text NOT NULL CHECK (aktion IN ('freigeben', 'ablehnen', 'sperren')),
	grund text,
	text_kopie text NOT NULL,
	entschieden_von uuid REFERENCES auth.users (id) ON DELETE SET NULL,
	created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.moderation_action ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Moderation liest das Protokoll" ON public.moderation_action
	FOR SELECT TO authenticated USING (public.ist_moderation());

-- Sichtbarkeit von Nachrichten neu: gemeldete Nachrichten ausblenden, Moderation sieht alles.
DROP POLICY "Freigegebene und eigene Nachrichten lesbar" ON public.comment;
CREATE POLICY "Freigegebene und eigene Nachrichten lesbar" ON public.comment
	FOR SELECT USING (
		(mod_status = 'frei' AND public.offene_meldungen(id) < 2)
		OR user_id = auth.uid()
		OR public.ist_moderation()
	);

-- Gesperrte Konten können nichts pinnen.
CREATE OR REPLACE FUNCTION public.comment_tageslimit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
	IF EXISTS (SELECT 1 FROM public.user_sperre WHERE user_id = NEW.user_id) THEN
		RAISE EXCEPTION 'Konto gesperrt' USING ERRCODE = 'P0403';
	END IF;
	IF (
		SELECT count(*) FROM public.comment
		WHERE user_id = NEW.user_id AND created_at > now() - interval '1 day'
	) >= 10 THEN
		RAISE EXCEPTION 'Tageslimit für Nachrichten erreicht' USING ERRCODE = 'P0429';
	END IF;
	RETURN NEW;
END;
$$;

-- Eine Entscheidung: freigeben, ablehnen oder ablehnen und Konto sperren.
CREATE OR REPLACE FUNCTION public.nachricht_moderieren(p_comment_id bigint, p_aktion text, p_grund text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
	c public.comment;
BEGIN
	IF NOT public.ist_moderation() THEN
		RAISE EXCEPTION 'Nur für die Moderation' USING ERRCODE = '42501';
	END IF;
	IF p_aktion NOT IN ('freigeben', 'ablehnen', 'sperren') THEN
		RAISE EXCEPTION 'Unbekannte Aktion %', p_aktion USING ERRCODE = '22023';
	END IF;

	SELECT * INTO c FROM public.comment WHERE id = p_comment_id FOR UPDATE;
	IF NOT FOUND THEN
		RAISE EXCEPTION 'Nachricht % gibt es nicht', p_comment_id USING ERRCODE = 'P0002';
	END IF;

	UPDATE public.comment
	SET mod_status = CASE WHEN p_aktion = 'freigeben' THEN 'frei' ELSE 'abgelehnt' END,
		moderiert_am = now(),
		moderiert_von = auth.uid()
	WHERE id = p_comment_id;

	UPDATE public.report SET erledigt_am = now()
	WHERE comment_id = p_comment_id AND erledigt_am IS NULL;

	IF p_aktion = 'sperren' THEN
		INSERT INTO public.user_sperre (user_id, grund, gesperrt_von)
		VALUES (c.user_id, p_grund, auth.uid())
		ON CONFLICT (user_id) DO NOTHING;
		-- Weitere offene Nachrichten des Kontos gehen nicht mehr online.
		UPDATE public.comment
		SET mod_status = 'abgelehnt', moderiert_am = now(), moderiert_von = auth.uid()
		WHERE user_id = c.user_id AND mod_status = 'pruefung';
	END IF;

	INSERT INTO public.moderation_action (comment_id, betroffen_user_id, aktion, grund, text_kopie, entschieden_von)
	VALUES (p_comment_id, c.user_id, p_aktion, p_grund, c.text, auth.uid());
END;
$$;
REVOKE EXECUTE ON FUNCTION public.nachricht_moderieren(bigint, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.nachricht_moderieren(bigint, text, text) TO authenticated;

-- Warteschlange: Nachrichten in Prüfung und gemeldete Nachrichten, älteste zuerst.
CREATE OR REPLACE VIEW public.moderation_warteschlange WITH (security_invoker = true) AS
SELECT
	c.id,
	c.text,
	c.mod_status,
	c.created_at,
	c.user_id,
	public.anzeigename(c.user_id) AS anzeigename,
	t.baumid,
	t.baumnummer,
	t.art_deutsch,
	st.strasse,
	public.offene_meldungen(c.id) AS meldungen,
	(SELECT array_agg(r.grund ORDER BY r.created_at) FILTER (WHERE r.grund IS NOT NULL)
		FROM public.report r WHERE r.comment_id = c.id AND r.erledigt_am IS NULL) AS meldegruende
FROM public.comment c
JOIN public.tree t ON t.id = c.tree_id
JOIN public.site st ON st.id = t.site_id
WHERE public.ist_moderation()
	AND (c.mod_status = 'pruefung' OR public.offene_meldungen(c.id) > 0);

GRANT SELECT ON public.moderation_warteschlange TO authenticated;

-- Protokoll mit Namen für die Moderationsseite
CREATE OR REPLACE VIEW public.moderation_protokoll WITH (security_invoker = true) AS
SELECT
	a.id,
	a.aktion,
	a.grund,
	a.text_kopie,
	a.created_at,
	public.anzeigename(a.betroffen_user_id) AS betroffen,
	public.anzeigename(a.entschieden_von) AS entschieden_von
FROM public.moderation_action a;

GRANT SELECT ON public.moderation_protokoll TO authenticated;
