/**
 * M1: bereitet einen gesicherten Kataster-Stand für das Gieß-den-Kiez-Grundgerüst auf.
 *
 * Schreibt
 *   - app/public/data/trees.geojson   Kartenquelle (Punkt, id = baumid)
 *   - api/supabase/seed.sql           Zeilen für die Tabelle public.trees
 *
 * Ab M2 ersetzt das eigene Datenmodell (kataster_snapshot, tree, site …) diese Brücke.
 *
 * Aufruf:
 *   node --experimental-strip-types harvester/src/export-gdk.ts data/snapshots/2026-01-01/finkenwerder.geojson.gz
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { gunzipSync } from "node:zlib";

interface Props {
	baumid: number;
	baumnummer?: string;
	gattung_latein?: string;
	gattung_deutsch?: string;
	art_latein?: string;
	art_deutsch?: string;
	pflanzjahr?: number | null;
	kronendurchmesser?: number | null;
	stammumfang?: number | null;
	strasse?: string;
	hausnummer?: string;
	bezirk?: string;
	daten_aus_vorjahr?: number;
}
interface Feature {
	geometry: { type: "MultiPoint" | "Point"; coordinates: number[][] | number[] };
	properties: Props;
}

const GEOJSON_OUT = "app/public/data/trees.geojson";
const SQL_OUT = "api/supabase/seed.sql";

export function pointOf(f: Feature): [number, number] {
	const c = f.geometry.coordinates;
	const p = (Array.isArray(c[0]) ? c[0] : c) as number[];
	return [Number(p[0].toFixed(7)), Number(p[1].toFixed(7))];
}

export function alter(pflanzjahr: number | null | undefined, stichjahr: number): number | "" {
	if (!pflanzjahr || pflanzjahr < 1700) return "";
	return Math.max(0, stichjahr - pflanzjahr);
}

function sql(v: string | number | null | undefined): string {
	if (v === null || v === undefined || v === "") return "NULL";
	return `'${String(v).replaceAll("'", "''")}'`;
}

async function main(): Promise<void> {
	const src = process.argv[2];
	if (!src) throw new Error("Pfad zum Snapshot fehlt");
	const fc = JSON.parse(gunzipSync(await readFile(src)).toString("utf8")) as {
		features: Feature[];
	};
	const stichjahr = fc.features[0]?.properties.daten_aus_vorjahr ?? new Date().getFullYear();

	const mapFeatures = fc.features.map((f) => {
		const p = f.properties;
		return {
			type: "Feature",
			id: p.baumid,
			geometry: { type: "Point", coordinates: pointOf(f) },
			properties: {
				id: String(p.baumid),
				baumnummer: p.baumnummer ?? "",
				gattung: p.gattung_deutsch ?? "",
				// Baumbook F2: Filterfelder
				art: p.art_deutsch ?? "",
				pflanzjahr: p.pflanzjahr && p.pflanzjahr >= 1700 ? p.pflanzjahr : null,
				stammumfang: p.stammumfang || null,
				status: "aktiv",
				age: alter(p.pflanzjahr, stichjahr),
				krone: p.kronendurchmesser || null,
				// Felder, die die Gieß-den-Kiez-Stile erwarten
				district: p.bezirk ?? "",
				total_water_sum_liters: 0,
				watering_sum: 0,
				is_adopted_by_users: "False",
			},
		};
	});
	await mkdir(dirname(GEOJSON_OUT), { recursive: true });
	await writeFile(GEOJSON_OUT, JSON.stringify({ type: "FeatureCollection", features: mapFeatures }));

	const cols =
		'"id", "lat", "lng", "art_dtsch", "art_bot", "gattung_deutsch", "gattung", "strname", "hausnr", "pflanzjahr", "standalter", "kronedurch", "stammumfg", "bezirk", "eigentuemer", "standortnr", "kennzeich", "geom"';
	const rows = fc.features.map((f) => {
		const p = f.properties;
		const [lng, lat] = pointOf(f);
		const hausnr = p.hausnummer && p.hausnummer !== "0" ? p.hausnummer : null;
		return `(${[
			sql(String(p.baumid)),
			sql(String(lat)),
			sql(String(lng)),
			sql(p.art_deutsch),
			sql(p.art_latein),
			sql(p.gattung_deutsch),
			sql(p.gattung_latein),
			sql(p.strasse),
			sql(hausnr),
			sql(p.pflanzjahr || null),
			sql(alter(p.pflanzjahr, stichjahr)),
			sql(p.kronendurchmesser),
			sql(p.stammumfang),
			sql(p.bezirk),
			sql("Freie und Hansestadt Hamburg"),
			sql(p.baumnummer),
			sql(p.baumnummer),
			`ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)`,
		].join(", ")})`;
	});
	const header = `-- Erzeugt von harvester/src/export-gdk.ts aus ${src}\n-- ${rows.length} Straßenbäume, Kataster-Stand 1.1.${stichjahr}\n`;
	await writeFile(SQL_OUT, `${header}INSERT INTO "public"."trees" (${cols}) VALUES\n${rows.join(",\n")};\n`);
	console.error(`${mapFeatures.length} Bäume → ${GEOJSON_OUT}, ${SQL_OUT}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
	main().catch((err: unknown) => {
		console.error(err);
		process.exit(1);
	});
}
