-- Baumbook M5: zwei Jahresstände vergleichen (Konzept, Abschnitt „Zwei Stände vergleichen“)
--
-- Aufruf durch den Harvester nach kataster_stand_uebernehmen(), je Stadtteil:
--   select kataster_staende_vergleichen(<neuer Stand>, 'Finkenwerder');
-- Verglichen wird mit dem jüngsten älteren, vollständigen Stand. Wiederholbar.
--
--   verschwunden  im alten Stand, nicht im neuen   → status verschwunden, Event kataster_entfernt
--   neu           im neuen Stand, nicht im alten   → Nachfolger eines verschwundenen Baums am selben
--                 Standort (gleicher standort_key) oder im Umkreis von 20 m → vorgaenger_id, gleiche site,
--                 Event ersatz_erkannt
--   Art geändert                                   → Event art_geaendert
--   verschoben (> 5 m) und andere Änderungen       → nur neue Version, kein Event

CREATE INDEX IF NOT EXISTS event_typ_idx ON public.event (typ, created_at DESC);
CREATE INDEX IF NOT EXISTS tree_status_idx ON public.tree (status);

-- Abstand für Nachfolger und Verschiebung, in Metern
CREATE OR REPLACE FUNCTION public.ersatz_umkreis_m() RETURNS double precision
LANGUAGE sql IMMUTABLE AS $$ SELECT 20::double precision $$;

CREATE OR REPLACE FUNCTION public.kataster_staende_vergleichen(p_snapshot_id bigint, p_stadtteil text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, extensions
AS $$
DECLARE
	v_neu_stichtag date;
	v_alt_id bigint;
	v_alt_stichtag date;
	v_verschwunden integer := 0;
	v_neu integer := 0;
	v_ersatz integer := 0;
	v_art integer := 0;
	v_verschoben integer := 0;
	r record;
	v_vorgaenger record;
BEGIN
	SELECT stichtag INTO v_neu_stichtag FROM kataster_snapshot WHERE id = p_snapshot_id AND vollstaendig;
	IF v_neu_stichtag IS NULL THEN
		RAISE EXCEPTION 'Stand % ist nicht übernommen', p_snapshot_id;
	END IF;
	SELECT id, stichtag INTO v_alt_id, v_alt_stichtag
	FROM kataster_snapshot
	WHERE vollstaendig AND stichtag < v_neu_stichtag
	ORDER BY stichtag DESC LIMIT 1;
	IF v_alt_id IS NULL THEN
		RETURN jsonb_build_object('stichtag', v_neu_stichtag, 'vergleich', null);
	END IF;

	DROP TABLE IF EXISTS _alt;
	DROP TABLE IF EXISTS _neu;
	CREATE TEMP TABLE _alt ON COMMIT DROP AS
	SELECT baumid, baumnummer, art_latein, art_deutsch, geom FROM kataster_tree_version
	WHERE snapshot_id = v_alt_id
		AND (p_stadtteil IS NULL OR stadtteil = p_stadtteil OR (p_stadtteil = '' AND stadtteil IS NULL));
	CREATE TEMP TABLE _neu ON COMMIT DROP AS
	SELECT baumid, baumnummer, art_latein, art_deutsch, geom FROM kataster_tree_version
	WHERE snapshot_id = p_snapshot_id
		AND (p_stadtteil IS NULL OR stadtteil = p_stadtteil OR (p_stadtteil = '' AND stadtteil IS NULL));
	CREATE INDEX ON _alt (baumid);
	CREATE INDEX ON _neu (baumid);

	-- Verschwunden. Ein Baum, der in einen anderen Stadtteil „wandert“, steht im neuen Stand
	-- noch irgendwo und gilt nicht als verschwunden.
	WITH weg AS (
		UPDATE tree t SET status = 'verschwunden', updated_at = now()
		FROM _alt a
		WHERE t.baumid = a.baumid
			AND t.status <> 'verschwunden'
			AND NOT EXISTS (SELECT 1 FROM kataster_tree_version v WHERE v.snapshot_id = p_snapshot_id AND v.baumid = a.baumid)
		RETURNING t.id, t.site_id
	)
	INSERT INTO event (typ, tree_id, site_id, payload)
	SELECT 'kataster_entfernt', w.id, w.site_id,
		jsonb_build_object('stichtag', v_neu_stichtag, 'zuletzt_im_stand', v_alt_stichtag)
	FROM weg w
	WHERE NOT EXISTS (
		SELECT 1 FROM event e WHERE e.tree_id = w.id AND e.typ = 'kataster_entfernt'
			AND e.payload ->> 'stichtag' = v_neu_stichtag::text
	);
	SELECT count(*) INTO v_verschwunden
	FROM _alt a JOIN tree t ON t.baumid = a.baumid
	WHERE t.status = 'verschwunden'
		AND NOT EXISTS (SELECT 1 FROM kataster_tree_version v WHERE v.snapshot_id = p_snapshot_id AND v.baumid = a.baumid);

	-- Neu: Nachfolger suchen, erst am selben Standort, dann im Umkreis. Jeder Vorgänger nur einmal.
	FOR r IN
		SELECT t.id, t.site_id, t.geom, t.vorgaenger_id, standort_key(t.baumnummer) AS skey
		FROM _neu n
		JOIN tree t ON t.baumid = n.baumid
		WHERE NOT EXISTS (SELECT 1 FROM kataster_tree_version v WHERE v.snapshot_id = v_alt_id AND v.baumid = n.baumid)
		ORDER BY n.baumid
	LOOP
		v_neu := v_neu + 1;
		IF r.vorgaenger_id IS NOT NULL THEN
			v_ersatz := v_ersatz + 1;
			CONTINUE;
		END IF;
		SELECT t.id, t.site_id, t.baumnummer INTO v_vorgaenger
		FROM tree t
		WHERE t.status = 'verschwunden'
			AND t.id <> r.id
			AND NOT EXISTS (SELECT 1 FROM tree n WHERE n.vorgaenger_id = t.id)
			AND (
				(r.skey IS NOT NULL AND standort_key(t.baumnummer) = r.skey)
				OR ST_DWithin(t.geom::geography, r.geom::geography, ersatz_umkreis_m())
			)
		ORDER BY (r.skey IS NOT NULL AND standort_key(t.baumnummer) = r.skey) DESC,
			ST_Distance(t.geom::geography, r.geom::geography),
			t.baumid
		LIMIT 1;
		IF v_vorgaenger.id IS NULL THEN
			CONTINUE;
		END IF;
		UPDATE tree SET vorgaenger_id = v_vorgaenger.id, site_id = v_vorgaenger.site_id, updated_at = now()
		WHERE id = r.id;
		INSERT INTO event (typ, tree_id, site_id, payload)
		VALUES ('ersatz_erkannt', r.id, v_vorgaenger.site_id, jsonb_build_object(
			'stichtag', v_neu_stichtag,
			'vorgaenger_id', v_vorgaenger.id,
			'vorgaenger_baumnummer', v_vorgaenger.baumnummer,
			'abstand_m', round(ST_Distance(
				(SELECT geom FROM tree WHERE id = v_vorgaenger.id)::geography, r.geom::geography
			)::numeric, 1)
		));
		v_ersatz := v_ersatz + 1;
	END LOOP;

	-- Art geändert: deutet auf Neupflanzung oder Korrektur
	WITH geaendert AS (
		SELECT t.id, t.site_id, a.art_deutsch AS alt_deutsch, a.art_latein AS alt_latein,
			n.art_deutsch AS neu_deutsch, n.art_latein AS neu_latein
		FROM _neu n
		JOIN _alt a ON a.baumid = n.baumid
		JOIN tree t ON t.baumid = n.baumid
		WHERE COALESCE(a.art_latein, '') <> COALESCE(n.art_latein, '')
	), neu_eingetragen AS (
		INSERT INTO event (typ, tree_id, site_id, payload)
		SELECT 'art_geaendert', g.id, g.site_id, jsonb_build_object(
			'stichtag', v_neu_stichtag,
			'alt', jsonb_build_object('deutsch', g.alt_deutsch, 'latein', g.alt_latein),
			'neu', jsonb_build_object('deutsch', g.neu_deutsch, 'latein', g.neu_latein)
		)
		FROM geaendert g
		WHERE NOT EXISTS (
			SELECT 1 FROM event e WHERE e.tree_id = g.id AND e.typ = 'art_geaendert'
				AND e.payload ->> 'stichtag' = v_neu_stichtag::text
		)
		RETURNING 1
	)
	SELECT (SELECT count(*) FROM geaendert) INTO v_art;

	-- Verschoben: nur zählen, gilt als Korrektur
	SELECT count(*) INTO v_verschoben
	FROM _neu n JOIN _alt a ON a.baumid = n.baumid
	WHERE NOT ST_DWithin(a.geom::geography, n.geom::geography, 5);

	RETURN jsonb_build_object(
		'stichtag', v_neu_stichtag,
		'vergleich', v_alt_stichtag,
		'verschwunden', v_verschwunden,
		'neu', v_neu,
		'ersatz_erkannt', v_ersatz,
		'art_geaendert', v_art,
		'verschoben', v_verschoben
	);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.kataster_staende_vergleichen(bigint, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.kataster_staende_vergleichen(bigint, text) TO service_role;

-- Baumseite: Vorgänger, Nachfolger und Ereignisse (Chronik). Neue Spalten nur am Ende.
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
	), '[]'::jsonb) AS jahresstaende,
	vg.baumnummer AS vorgaenger_baumnummer,
	vg.art_deutsch AS vorgaenger_art,
	ng.baumnummer AS nachfolger_baumnummer,
	ng.art_deutsch AS nachfolger_art,
	COALESCE((
		SELECT jsonb_agg(jsonb_build_object('typ', e.typ, 'payload', e.payload) ORDER BY e.payload ->> 'stichtag', e.id)
		FROM event e
		WHERE e.tree_id = t.id AND e.typ IN ('kataster_entfernt', 'ersatz_erkannt', 'art_geaendert')
	), '[]'::jsonb) AS ereignisse
FROM tree t
JOIN site si ON si.id = t.site_id
LEFT JOIN tree vg ON vg.id = t.vorgaenger_id
LEFT JOIN LATERAL (
	SELECT n.baumnummer, n.art_deutsch FROM tree n WHERE n.vorgaenger_id = t.id ORDER BY n.baumid LIMIT 1
) ng ON true;

GRANT SELECT ON public.tree_page TO anon, authenticated;

-- Kartenquelle (F5): ehemalige Bäume bleiben, Ersatz ist markiert.
-- harvester/src/export-karte.ts schreibt daraus app/public/data/trees.geojson.
CREATE OR REPLACE VIEW public.karte_baeume WITH (security_invoker = true) AS
SELECT
	t.baumid,
	t.baumnummer,
	t.gattung_deutsch,
	t.art_deutsch,
	t.pflanzjahr,
	t.stammumfang,
	t.kronendurchmesser,
	t.status,
	t.vorgaenger_id IS NOT NULL AS ersatz,
	si.stadtteil,
	round(ST_X(t.geom)::numeric, 7) AS lng,
	round(ST_Y(t.geom)::numeric, 7) AS lat
FROM tree t
JOIN site si ON si.id = t.site_id
WHERE t.quelle = 'kataster';

GRANT SELECT ON public.karte_baeume TO anon, authenticated;
