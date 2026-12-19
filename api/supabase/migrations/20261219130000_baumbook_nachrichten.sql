-- Baumbook M3: Nachrichten an einen Baum pinnen (Konzept F10, Kommentare mit Moderation)
--
-- Jede Nachricht startet mit mod_status = 'pruefung' und ist erst nach Freigabe
-- für alle sichtbar. Die Verfasserin sieht ihre eigenen Nachrichten sofort.

CREATE TABLE public.comment (
	id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	tree_id uuid NOT NULL REFERENCES public.tree (id) ON DELETE CASCADE,
	user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
	text text NOT NULL CHECK (char_length(btrim(text)) BETWEEN 1 AND 500),
	mod_status text NOT NULL DEFAULT 'pruefung' CHECK (mod_status IN ('pruefung', 'frei', 'abgelehnt')),
	created_at timestamptz NOT NULL DEFAULT now(),
	moderiert_am timestamptz,
	moderiert_von uuid REFERENCES auth.users (id) ON DELETE SET NULL
);
CREATE INDEX comment_tree_idx ON public.comment (tree_id, created_at DESC);
CREATE INDEX comment_warteschlange_idx ON public.comment (created_at) WHERE mod_status = 'pruefung';

ALTER TABLE public.comment ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Freigegebene und eigene Nachrichten lesbar" ON public.comment
	FOR SELECT USING (mod_status = 'frei' OR user_id = auth.uid());

CREATE POLICY "Angemeldete pinnen eigene Nachrichten zur Prüfung" ON public.comment
	FOR INSERT TO authenticated
	WITH CHECK (user_id = auth.uid() AND mod_status = 'pruefung' AND moderiert_am IS NULL AND moderiert_von IS NULL);

CREATE POLICY "Eigene Nachrichten löschen" ON public.comment
	FOR DELETE TO authenticated USING (user_id = auth.uid());

-- Kein UPDATE für Nutzer:innen: Freigabe nur durch Moderation (service_role).

-- Limit: höchstens 10 Nachrichten je Konto und Tag (Konzept, Weitere Schutzmaßnahmen)
CREATE OR REPLACE FUNCTION public.comment_tageslimit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
	IF (
		SELECT count(*) FROM public.comment
		WHERE user_id = NEW.user_id AND created_at > now() - interval '1 day'
	) >= 10 THEN
		RAISE EXCEPTION 'Tageslimit für Nachrichten erreicht' USING ERRCODE = 'P0429';
	END IF;
	RETURN NEW;
END;
$$;

CREATE TRIGGER comment_tageslimit BEFORE INSERT ON public.comment
	FOR EACH ROW EXECUTE FUNCTION public.comment_tageslimit();

-- Anzeigename einer Person. profiles ist per RLS nur für die eigene Zeile lesbar,
-- deshalb SECURITY DEFINER; zurück kommt nur der Name, nie die E-Mail-Adresse.
CREATE OR REPLACE FUNCTION public.anzeigename(p_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
	SELECT username::text FROM public.profiles WHERE id = p_user_id
$$;

-- Öffentliche Ansicht mit Anzeigenamen; E-Mail-Adressen erscheinen nie.
-- security_invoker: es gelten die RLS-Regeln von comment.
CREATE OR REPLACE VIEW public.comment_public WITH (security_invoker = true) AS
SELECT
	c.id,
	c.tree_id,
	c.text,
	c.mod_status,
	c.created_at,
	c.user_id = auth.uid() AS ist_eigene,
	public.anzeigename(c.user_id) AS anzeigename
FROM public.comment c;

GRANT SELECT ON public.comment_public TO anon, authenticated;
