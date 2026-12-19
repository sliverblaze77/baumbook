-- Baumbook M4: Fälllisten der Bezirke, ihre Einträge und die Zuordnung zu Bäumen (F4–F6)
--
-- Import: harvester/src/faellliste-import.ts (service_role).
-- Prüfen: Redaktion über zuordnung_pruefen().

CREATE TABLE public.felling_list (
	id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	bezirk text NOT NULL,
	stand date NOT NULL,
	titel text NOT NULL,
	quelle_url text,
	pdf_sha256 text NOT NULL UNIQUE,
	created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.felling_list_entry (
	id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	list_id bigint NOT NULL REFERENCES public.felling_list (id) ON DELETE CASCADE,
	stadtteil text NOT NULL,
	nr integer,
	kennung text NOT NULL,
	strasse_roh text NOT NULL,
	baumart_roh text,
	stueck integer,
	stu_roh text,
	schadbild text,
	ersatz_roh text,
	ersatz_anzahl_ja integer
);
CREATE INDEX felling_list_entry_list_idx ON public.felling_list_entry (list_id);

-- Eine Zeile je Baum einer Listenzeile; Spannen für mehrere Bäume bleiben eine Zeile (anzahl > 1).
CREATE TABLE public.felling_match (
	id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	entry_id bigint NOT NULL REFERENCES public.felling_list_entry (id) ON DELETE CASCADE,
	position integer NOT NULL,
	baumart text,
	stu integer,
	stu_von integer,
	stu_bis integer,
	anzahl integer NOT NULL DEFAULT 1 CHECK (anzahl >= 1),
	strasse_kataster text,
	tree_id uuid REFERENCES public.tree (id) ON DELETE SET NULL,
	qualitaet text NOT NULL
		CHECK (qualitaet IN ('eindeutig', 'wahrscheinlich', 'mehrdeutig', 'nur_strasse', 'kein_treffer', 'manuell')),
	abweichung_cm integer,
	kandidaten integer,
	geprueft_von uuid REFERENCES auth.users (id) ON DELETE SET NULL,
	geprueft_am timestamptz,
	notiz text,
	UNIQUE (entry_id, position)
);
CREATE INDEX felling_match_tree_idx ON public.felling_match (tree_id);
-- für „Ersatz erkannt“ in faellliste_zeilen
CREATE INDEX IF NOT EXISTS tree_vorgaenger_idx ON public.tree (vorgaenger_id);

ALTER TABLE public.felling_list ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.felling_list_entry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.felling_match ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Fälllisten öffentlich lesbar" ON public.felling_list FOR SELECT USING (true);
CREATE POLICY "Fälllisten-Einträge öffentlich lesbar" ON public.felling_list_entry FOR SELECT USING (true);
CREATE POLICY "Zuordnungen öffentlich lesbar" ON public.felling_match FOR SELECT USING (true);
-- Schreiben nur über den Import (service_role) und zuordnung_pruefen()
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.felling_list, public.felling_list_entry, public.felling_match FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.ist_redaktion()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
	SELECT EXISTS (
		SELECT 1 FROM public.user_role
		WHERE user_id = auth.uid() AND rolle IN ('redaktion', 'admin')
	)
$$;
GRANT EXECUTE ON FUNCTION public.ist_redaktion() TO anon, authenticated;

-- Zuordnungen, die als Fällliste eines Baums gelten (Konzept: eindeutig, wahrscheinlich oder geprüft)
CREATE OR REPLACE FUNCTION public.zuordnung_gilt(p_qualitaet text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$ SELECT p_qualitaet IN ('eindeutig', 'wahrscheinlich', 'manuell') $$;

-- Redaktion bestätigt, ändert oder löst eine Zuordnung.
-- p_baumnummer NULL: kein Baum (kein Treffer). Sonst wird der Baum fest zugeordnet (manuell).
CREATE OR REPLACE FUNCTION public.zuordnung_pruefen(p_match_id bigint, p_baumnummer text, p_notiz text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
	v_tree uuid;
BEGIN
	IF NOT public.ist_redaktion() THEN
		RAISE EXCEPTION 'Nur für die Redaktion' USING ERRCODE = '42501';
	END IF;
	IF p_baumnummer IS NOT NULL THEN
		SELECT id INTO v_tree FROM public.tree WHERE baumnummer = p_baumnummer;
		IF v_tree IS NULL THEN
			RAISE EXCEPTION 'Baumnummer % nicht gefunden', p_baumnummer USING ERRCODE = 'P0002';
		END IF;
	END IF;
	UPDATE public.felling_match
	SET tree_id = v_tree,
		qualitaet = CASE WHEN v_tree IS NULL THEN 'kein_treffer' ELSE 'manuell' END,
		geprueft_von = auth.uid(),
		geprueft_am = now(),
		notiz = COALESCE(p_notiz, notiz)
	WHERE id = p_match_id AND anzahl = 1;
	IF NOT FOUND THEN
		RAISE EXCEPTION 'Zuordnung % gibt es nicht oder sie gilt für mehrere Bäume', p_match_id USING ERRCODE = 'P0002';
	END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.zuordnung_pruefen(bigint, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.zuordnung_pruefen(bigint, text, text) TO authenticated;

-- Alle Zeilen einer Fällliste mit Zuordnung, für die Seite „Fällliste“ und die Redaktion
CREATE OR REPLACE VIEW public.faellliste_zeilen WITH (security_invoker = true) AS
SELECT
	m.id AS match_id,
	l.id AS list_id,
	l.titel AS liste,
	l.stand,
	l.bezirk,
	e.stadtteil,
	e.nr,
	e.strasse_roh,
	e.schadbild,
	e.ersatz_roh,
	CASE
		WHEN e.ersatz_anzahl_ja IS NULL THEN NULL
		WHEN e.ersatz_anzahl_ja >= COALESCE(e.stueck, 1) THEN m.anzahl
		ELSE LEAST(m.anzahl, e.ersatz_anzahl_ja)
	END AS ersatz_zugesagt,
	m.position,
	m.baumart,
	m.stu,
	m.stu_von,
	m.stu_bis,
	m.anzahl,
	m.strasse_kataster,
	m.qualitaet,
	m.abweichung_cm,
	m.kandidaten,
	m.geprueft_am IS NOT NULL AS geprueft,
	m.notiz,
	t.baumid,
	t.baumnummer,
	t.art_deutsch AS kataster_art,
	t.stammumfang AS kataster_stammumfang,
	t.status AS baum_status,
	EXISTS (SELECT 1 FROM public.tree n WHERE n.vorgaenger_id = t.id) AS ersatz_erkannt
FROM public.felling_match m
JOIN public.felling_list_entry e ON e.id = m.entry_id
JOIN public.felling_list l ON l.id = e.list_id
LEFT JOIN public.tree t ON t.id = m.tree_id;

GRANT SELECT ON public.faellliste_zeilen TO anon, authenticated;

-- F4: Fällliste je Baum (nur gültige Zuordnungen)
CREATE OR REPLACE VIEW public.baum_faellliste WITH (security_invoker = true) AS
SELECT *
FROM public.faellliste_zeilen
WHERE baumid IS NOT NULL AND public.zuordnung_gilt(qualitaet);

GRANT SELECT ON public.baum_faellliste TO anon, authenticated;

-- F6: Bilanz je Stadtteil und Straße
CREATE OR REPLACE VIEW public.faellliste_bilanz WITH (security_invoker = true) AS
SELECT
	z.bezirk,
	z.stadtteil,
	COALESCE(z.strasse_kataster, z.strasse_roh) AS strasse,
	sum(z.anzahl)::int AS faellungen,
	sum(COALESCE(z.ersatz_zugesagt, 0))::int AS ersatz_zugesagt,
	count(*) FILTER (WHERE z.baum_status = 'aktiv')::int AS altbaum_steht,
	count(*) FILTER (WHERE z.baum_status = 'verschwunden')::int AS gefaellt,
	count(*) FILTER (WHERE z.ersatz_erkannt)::int AS ersatz_erkannt,
	(sum(COALESCE(z.ersatz_zugesagt, 0)) - count(*) FILTER (WHERE z.ersatz_erkannt))::int AS differenz,
	string_agg(DISTINCT z.liste, ', ') AS listen
FROM public.faellliste_zeilen z
GROUP BY z.bezirk, z.stadtteil, COALESCE(z.strasse_kataster, z.strasse_roh);

GRANT SELECT ON public.faellliste_bilanz TO anon, authenticated;
