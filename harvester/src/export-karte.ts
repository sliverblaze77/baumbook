/**
 * M5: schreibt die Kartenquelle aus dem Datenmodell (Sicht karte_baeume).
 * Anders als export-gdk.ts (aus einem Snapshot) enthält sie ehemalige Bäume
 * (status verschwunden) und markiert erkannten Ersatz. Nach jedem Jahresstand ausführen.
 *
 * Umgebung: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (oder SUPABASE_ANON_KEY)
 * Aufruf:
 *   node --experimental-strip-types harvester/src/export-karte.ts [--stadtteil Finkenwerder] [--ziel app/public/data/trees.geojson]
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export interface KartenBaum {
	baumid: number;
	baumnummer: string | null;
	gattung_deutsch: string | null;
	art_deutsch: string | null;
	pflanzjahr: number | null;
	stammumfang: number | null;
	kronendurchmesser: number | null;
	status: string;
	ersatz: boolean;
	stadtteil: string | null;
	lng: number;
	lat: number;
}

const SEITE = 1000;

function arg(name: string, standard: string): string {
	const i = process.argv.indexOf(name);
	return i >= 0 ? process.argv[i + 1] : standard;
}

export function feature(b: KartenBaum, jahr: number) {
	const pflanzjahr = b.pflanzjahr && b.pflanzjahr >= 1700 ? b.pflanzjahr : null;
	return {
		type: "Feature",
		id: b.baumid,
		geometry: { type: "Point", coordinates: [Number(b.lng), Number(b.lat)] },
		properties: {
			id: String(b.baumid),
			baumnummer: b.baumnummer ?? "",
			gattung: b.gattung_deutsch ?? "",
			art: b.art_deutsch ?? "",
			pflanzjahr,
			stammumfang: b.stammumfang ? Number(b.stammumfang) : null,
			status: b.status,
			// Baumbook F5: Nachfolger eines gefällten Baums
			ersatz: b.ersatz,
			age: pflanzjahr ? Math.max(0, jahr - pflanzjahr) : "",
			krone: b.kronendurchmesser ? Number(b.kronendurchmesser) : null,
			// Felder, die die Gieß-den-Kiez-Stile erwarten
			district: "Hamburg-Mitte",
			total_water_sum_liters: 0,
			watering_sum: 0,
			is_adopted_by_users: "False",
		},
	};
}

async function main(): Promise<void> {
	const url = process.env.SUPABASE_URL;
	const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_ANON_KEY;
	if (!url || !key) throw new Error("SUPABASE_URL und SUPABASE_SERVICE_ROLE_KEY fehlen");
	const stadtteil = arg("--stadtteil", "Finkenwerder");
	const ziel = arg("--ziel", "app/public/data/trees.geojson");

	const baeume: KartenBaum[] = [];
	for (let von = 0; ; von += SEITE) {
		const res = await fetch(
			`${url}/rest/v1/karte_baeume?select=*&stadtteil=eq.${encodeURIComponent(stadtteil)}&order=baumid`,
			{ headers: { apikey: key, authorization: `Bearer ${key}`, range: `${von}-${von + SEITE - 1}` } },
		);
		if (!res.ok) throw new Error(`karte_baeume: ${res.status} ${await res.text()}`);
		const seite = (await res.json()) as KartenBaum[];
		baeume.push(...seite);
		if (seite.length < SEITE) break;
	}
	const jahr = new Date().getFullYear();
	await mkdir(dirname(ziel), { recursive: true });
	await writeFile(
		ziel,
		JSON.stringify({ type: "FeatureCollection", features: baeume.map((b) => feature(b, jahr)) }),
	);
	const weg = baeume.filter((b) => b.status === "verschwunden").length;
	console.error(`${baeume.length} Bäume (${weg} ehemalige) → ${ziel}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
	main().catch((err: unknown) => {
		console.error(err);
		process.exit(1);
	});
}
