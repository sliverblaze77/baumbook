-- Baumbook M2: Datenmodell für Jahresstände, Standorte und Bäume (Konzept, Abschnitt Datenmodell)
--
-- Drei Ebenen:
--   kataster_snapshot / kataster_tree_version  – was ein Jahresstand sagt, unverändert
--   site                                       – wo ein Baum steht oder stand
--   tree                                       – ein Baum mit Lebenslauf
-- Katasterzeilen werden nie verändert, nur neue Stände hinzugefügt.

CREATE TABLE public.kataster_snapshot (
	id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	stichtag date NOT NULL UNIQUE,
	abgerufen_am timestamptz NOT NULL,
	quelle_url text NOT NULL,
	anzahl integer NOT NULL CHECK (anzahl >= 0),
	sha256 text NOT NULL,
	vollstaendig boolean NOT NULL DEFAULT false,
	created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.kataster_tree_version (
	snapshot_id bigint NOT NULL REFERENCES public.kataster_snapshot (id) ON DELETE RESTRICT,
	baumid bigint NOT NULL,
	baumnummer text,
	gattung_latein text,
	gattung_deutsch text,
	art_latein text,
	art_deutsch text,
	sorte_latein text,
	sorte_deutsch text,
	pflanzjahr integer,
	kronendurchmesser numeric,
	stammumfang numeric,
	strasse text,
	hausnummer text,
	ortsteil_nr integer,
	stadtteil text,
	bezirk text,
	daten_aus_vorjahr integer,
	roh jsonb NOT NULL,
	geom geometry(Point, 4326) NOT NULL,
	PRIMARY KEY (snapshot_id, baumid)
);
CREATE INDEX kataster_tree_version_stadtteil_idx ON public.kataster_tree_version (snapshot_id, stadtteil);
CREATE INDEX kataster_tree_version_geom_idx ON public.kataster_tree_version USING gist (geom);

CREATE TABLE public.site (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	standort_key text UNIQUE,
	geom geometry(Point, 4326) NOT NULL,
	strasse text,
	hausnummer text,
	stadtteil text,
	created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX site_geom_idx ON public.site USING gist (geom);

CREATE TABLE public.tree (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	site_id uuid NOT NULL REFERENCES public.site (id),
	quelle text NOT NULL DEFAULT 'kataster' CHECK (quelle IN ('kataster', 'nutzer')),
	baumid bigint UNIQUE,
	baumnummer text,
	art_deutsch text,
	art_latein text,
	gattung_deutsch text,
	gattung_latein text,
	pflanzjahr integer,
	stammumfang numeric,
	kronendurchmesser numeric,
	geom geometry(Point, 4326) NOT NULL,
	status text NOT NULL DEFAULT 'aktiv'
		CHECK (status IN ('aktiv', 'verschwunden', 'gemeldet_gefaellt', 'unbestaetigt')),
	erstmals_im_stand date,
	zuletzt_im_stand date,
	vorgaenger_id uuid REFERENCES public.tree (id),
	created_at timestamptz NOT NULL DEFAULT now(),
	updated_at timestamptz NOT NULL DEFAULT now(),
	CHECK (quelle <> 'kataster' OR baumid IS NOT NULL)
);
CREATE INDEX tree_site_idx ON public.tree (site_id);
CREATE INDEX tree_baumnummer_idx ON public.tree (baumnummer);
CREATE INDEX tree_geom_idx ON public.tree USING gist (geom);

CREATE TABLE public.event (
	id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	typ text NOT NULL,
	tree_id uuid REFERENCES public.tree (id),
	site_id uuid REFERENCES public.site (id),
	payload jsonb NOT NULL DEFAULT '{}'::jsonb,
	created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX event_tree_idx ON public.event (tree_id, created_at DESC);

-- Lesen darf jede:r, schreiben nur der Dienst (service_role umgeht RLS).
ALTER TABLE public.kataster_snapshot ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kataster_tree_version ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tree ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Jahresstände lesbar" ON public.kataster_snapshot FOR SELECT USING (true);
CREATE POLICY "Katasterversionen lesbar" ON public.kataster_tree_version FOR SELECT USING (true);
CREATE POLICY "Standorte lesbar" ON public.site FOR SELECT USING (true);
CREATE POLICY "Bäume lesbar" ON public.tree FOR SELECT USING (true);
CREATE POLICY "Ereignisse lesbar" ON public.event FOR SELECT USING (true);

-- Standort-Schlüssel: Baumnummer ohne laufende Nummer, z. B. H287-136-1 → H287-136
CREATE OR REPLACE FUNCTION public.standort_key(p_baumnummer text)
RETURNS text
LANGUAGE sql IMMUTABLE
AS $$
	SELECT CASE
		WHEN p_baumnummer ~ '^.+-[^-]+-[0-9]+$' THEN regexp_replace(p_baumnummer, '-[0-9]+$', '')
		ELSE NULL
	END
$$;

-- Schritt 1: Jahresstand anlegen. Ein bereits vollständiger Stand wird nicht überschrieben.
CREATE OR REPLACE FUNCTION public.kataster_snapshot_anlegen(
	p_stichtag date, p_abgerufen_am timestamptz, p_quelle_url text, p_anzahl integer, p_sha256 text
)
RETURNS bigint
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, extensions
AS $$
DECLARE
	v_id bigint;
	v_vollstaendig boolean;
	v_sha text;
BEGIN
	SELECT id, vollstaendig, sha256 INTO v_id, v_vollstaendig, v_sha
	FROM kataster_snapshot WHERE stichtag = p_stichtag;

	IF v_id IS NOT NULL THEN
		IF v_vollstaendig AND v_sha <> p_sha256 THEN
			RAISE EXCEPTION 'Stand % ist bereits mit anderer Prüfsumme gesichert', p_stichtag;
		END IF;
		RETURN v_id;
	END IF;

	INSERT INTO kataster_snapshot (stichtag, abgerufen_am, quelle_url, anzahl, sha256)
	VALUES (p_stichtag, p_abgerufen_am, p_quelle_url, p_anzahl, p_sha256)
	RETURNING id INTO v_id;
	RETURN v_id;
END;
$$;

-- Schritt 2: Rohzeilen eines Stands in Paketen einfügen (GeoJSON-Features als jsonb-Array).
CREATE OR REPLACE FUNCTION public.kataster_versionen_einfuegen(p_snapshot_id bigint, p_features jsonb)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, extensions
AS $$
DECLARE
	v_anzahl integer;
BEGIN
	IF (SELECT vollstaendig FROM kataster_snapshot WHERE id = p_snapshot_id) THEN
		RAISE EXCEPTION 'Stand % ist abgeschlossen und unveränderlich', p_snapshot_id;
	END IF;

	INSERT INTO kataster_tree_version (
		snapshot_id, baumid, baumnummer, gattung_latein, gattung_deutsch, art_latein, art_deutsch,
		sorte_latein, sorte_deutsch, pflanzjahr, kronendurchmesser, stammumfang, strasse, hausnummer,
		ortsteil_nr, stadtteil, bezirk, daten_aus_vorjahr, roh, geom
	)
	SELECT
		p_snapshot_id,
		(f -> 'properties' ->> 'baumid')::bigint,
		f -> 'properties' ->> 'baumnummer',
		f -> 'properties' ->> 'gattung_latein',
		f -> 'properties' ->> 'gattung_deutsch',
		f -> 'properties' ->> 'art_latein',
		f -> 'properties' ->> 'art_deutsch',
		f -> 'properties' ->> 'sorte_latein',
		f -> 'properties' ->> 'sorte_deutsch',
		NULLIF((f -> 'properties' ->> 'pflanzjahr')::integer, 0),
		(f -> 'properties' ->> 'kronendurchmesser')::numeric,
		(f -> 'properties' ->> 'stammumfang')::numeric,
		f -> 'properties' ->> 'strasse',
		f -> 'properties' ->> 'hausnummer',
		(f -> 'properties' ->> 'ortsteil_nr')::integer,
		f -> 'properties' ->> 'stadtteil',
		f -> 'properties' ->> 'bezirk',
		(f -> 'properties' ->> 'daten_aus_vorjahr')::integer,
		f,
		ST_SetSRID(ST_GeometryN(ST_GeomFromGeoJSON(f ->> 'geometry'), 1), 4326)
	FROM jsonb_array_elements(p_features) AS f
	ON CONFLICT (snapshot_id, baumid) DO NOTHING;

	GET DIAGNOSTICS v_anzahl = ROW_COUNT;
	RETURN v_anzahl;
END;
$$;

-- Schritt 3: Stand abschließen und Standorte und Bäume daraus ableiten.
-- p_stadtteil begrenzt die Ableitung auf einen Stadtteil ('' = Bäume ohne Stadtteil).
-- Für ganz Hamburg ruft der Harvester die Funktion je Stadtteil auf, damit kein
-- Aufruf die Zeitgrenze der API überschreitet.
-- Bäume des Stands werden angelegt oder aktualisiert. Den Vergleich zweier Stände
-- (verschwunden, Ersatz erkannt) übernimmt M5.
CREATE OR REPLACE FUNCTION public.kataster_stand_uebernehmen(p_snapshot_id bigint, p_stadtteil text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, extensions
AS $$
DECLARE
	v_stichtag date;
	v_soll integer;
	v_ist integer;
	v_neu integer;
	v_aktualisiert integer;
	v_sites integer;
BEGIN
	SELECT stichtag, anzahl INTO v_stichtag, v_soll FROM kataster_snapshot WHERE id = p_snapshot_id;
	IF v_stichtag IS NULL THEN
		RAISE EXCEPTION 'Stand % existiert nicht', p_snapshot_id;
	END IF;

	SELECT count(*) INTO v_ist FROM kataster_tree_version WHERE snapshot_id = p_snapshot_id;
	IF v_ist <> v_soll THEN
		RAISE EXCEPTION 'Stand % unvollständig: % von % Zeilen', v_stichtag, v_ist, v_soll;
	END IF;
	UPDATE kataster_snapshot SET vollstaendig = true WHERE id = p_snapshot_id;

	DROP TABLE IF EXISTS _stand;
	CREATE TEMP TABLE _stand ON COMMIT DROP AS
	SELECT v.*, COALESCE(standort_key(v.baumnummer), 'baumid:' || v.baumid) AS skey
	FROM kataster_tree_version v
	WHERE v.snapshot_id = p_snapshot_id
		AND (
			p_stadtteil IS NULL
			OR v.stadtteil = p_stadtteil
			OR (p_stadtteil = '' AND v.stadtteil IS NULL)
		);

	-- Ein Standort je Schlüssel, Lage des ersten Baums. Bäume ohne verwertbare
	-- Baumnummer bekommen einen eigenen Standort mit Schlüssel 'baumid:<baumid>'.
	INSERT INTO site (standort_key, geom, strasse, hausnummer, stadtteil)
	SELECT DISTINCT ON (s.skey) s.skey, s.geom, s.strasse, NULLIF(s.hausnummer, '0'), s.stadtteil
	FROM _stand s
	ORDER BY s.skey, s.baumnummer
	ON CONFLICT (standort_key) DO NOTHING;
	GET DIAGNOSTICS v_sites = ROW_COUNT;

	-- Bäume aktualisieren, die es schon gibt
	UPDATE tree t SET
		baumnummer = s.baumnummer,
		art_deutsch = s.art_deutsch,
		art_latein = s.art_latein,
		gattung_deutsch = s.gattung_deutsch,
		gattung_latein = s.gattung_latein,
		pflanzjahr = s.pflanzjahr,
		stammumfang = s.stammumfang,
		kronendurchmesser = s.kronendurchmesser,
		geom = s.geom,
		status = 'aktiv',
		erstmals_im_stand = LEAST(t.erstmals_im_stand, v_stichtag),
		zuletzt_im_stand = GREATEST(t.zuletzt_im_stand, v_stichtag),
		updated_at = now()
	FROM _stand s
	WHERE t.baumid = s.baumid;
	GET DIAGNOSTICS v_aktualisiert = ROW_COUNT;

	-- Neue Bäume
	INSERT INTO tree (
		site_id, quelle, baumid, baumnummer, art_deutsch, art_latein, gattung_deutsch, gattung_latein,
		pflanzjahr, stammumfang, kronendurchmesser, geom, erstmals_im_stand, zuletzt_im_stand
	)
	SELECT si.id, 'kataster', s.baumid, s.baumnummer, s.art_deutsch, s.art_latein, s.gattung_deutsch,
		s.gattung_latein, s.pflanzjahr, s.stammumfang, s.kronendurchmesser, s.geom, v_stichtag, v_stichtag
	FROM _stand s
	JOIN site si ON si.standort_key = s.skey
	WHERE NOT EXISTS (SELECT 1 FROM tree t WHERE t.baumid = s.baumid);

	SELECT count(*) INTO v_neu FROM tree WHERE erstmals_im_stand = v_stichtag AND created_at >= now();

	RETURN jsonb_build_object(
		'stichtag', v_stichtag,
		'zeilen_im_stand', v_ist,
		'uebernommen', (SELECT count(*) FROM _stand),
		'neue_baeume', v_neu,
		'aktualisierte_baeume', v_aktualisiert,
		'neue_standorte', v_sites
	);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.kataster_snapshot_anlegen(date, timestamptz, text, integer, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.kataster_versionen_einfuegen(bigint, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.kataster_stand_uebernehmen(bigint, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.kataster_snapshot_anlegen(date, timestamptz, text, integer, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.kataster_versionen_einfuegen(bigint, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.kataster_stand_uebernehmen(bigint, text) TO service_role;

-- Ansicht für die Baumseite: ein Baum mit Standort und allen Jahresständen
CREATE OR REPLACE VIEW public.tree_page WITH (security_invoker = true) AS
SELECT
	t.id,
	t.baumid,
	t.baumnummer,
	t.art_deutsch,
	t.art_latein,
	t.gattung_deutsch,
	t.gattung_latein,
	t.pflanzjahr,
	t.stammumfang,
	t.kronendurchmesser,
	t.status,
	t.quelle,
	t.erstmals_im_stand,
	t.zuletzt_im_stand,
	t.vorgaenger_id,
	ST_X(t.geom) AS lng,
	ST_Y(t.geom) AS lat,
	si.id AS site_id,
	si.standort_key,
	si.strasse,
	si.hausnummer,
	si.stadtteil,
	COALESCE((
		SELECT jsonb_agg(jsonb_build_object(
			'stichtag', ks.stichtag,
			'stammumfang', v.stammumfang,
			'kronendurchmesser', v.kronendurchmesser,
			'pflanzjahr', v.pflanzjahr
		) ORDER BY ks.stichtag)
		FROM kataster_tree_version v
		JOIN kataster_snapshot ks ON ks.id = v.snapshot_id
		WHERE v.baumid = t.baumid
	), '[]'::jsonb) AS jahresstaende
FROM tree t
JOIN site si ON si.id = t.site_id;

GRANT SELECT ON public.tree_page TO anon, authenticated;
