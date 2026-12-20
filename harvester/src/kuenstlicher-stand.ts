/**
 * M5: erzeugt aus einem gesicherten Stand einen künstlich veränderten Folgestand,
 * um den Vergleich zweier Jahresstände zu testen, bevor es den echten Stand 1.1.2027 gibt.
 *
 * Nur für lokale Tests. Nie nach data/snapshots/ schreiben: dort liegen nur echte Stände.
 *
 * Aufruf:
 *   node --experimental-strip-types harvester/src/kuenstlicher-stand.ts \
 *     data/snapshots/2026-01-01/finkenwerder.geojson.gz /tmp/stand-2027
 * Danach: npm run baumbuch -- --stand /tmp/stand-2027/finkenwerder.geojson.gz --ziel /tmp/daten-2027
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";

interface Feature {
	type: "Feature";
	id?: number;
	geometry: { type: "MultiPoint"; coordinates: number[][] };
	properties: Record<string, unknown> & {
		baumid: number;
		baumnummer?: string;
		stammumfang?: number | null;
		daten_aus_vorjahr?: number;
	};
}

/** Was der Folgestand ändert. Bäume aus der Fällliste Finkenwerder, damit auch die Bilanz etwas zeigt. */
export const AENDERUNGEN = {
	/** gefällt, Nachfolger am selben Standort (Baumnummer …-2) */
	ersatzGleicherStandort: "M175-7-1",
	/** gefällt, Nachfolger mit anderer Baumnummer 6 m entfernt */
	ersatzImUmkreis: "H287-43-1",
	/** gefällt ohne Ersatz */
	ohneErsatz: ["F123-47-1", "N169-87-1"],
	/** Art im Kataster geändert */
	artGeaendert: "F122-83-1",
	/** um 10 m verschoben (Korrektur, kein Ereignis) */
	verschoben: "F122-134-1",
} as const;

/** Erwartetes Ergebnis von kataster_staende_vergleichen() für den Folgestand */
export const ERWARTET = {
	verschwunden: 4,
	neu: 3,
	ersatz_erkannt: 2,
	art_geaendert: 1,
	verschoben: 1,
};

const NEUE_BAUMID = 990000001;
const METER_LAT = 1 / 111_320;

function verschieben(f: Feature, meterOst: number): number[][] {
	const [lng, lat] = f.geometry.coordinates[0];
	const meterLng = METER_LAT / Math.cos((lat * Math.PI) / 180);
	return [[lng + meterOst * meterLng, lat]];
}

function jungbaum(vorbild: Feature, baumid: number, baumnummer: string, koordinaten: number[][], jahr: number): Feature {
	return {
		type: "Feature",
		geometry: { type: "MultiPoint", coordinates: koordinaten },
		properties: {
			...vorbild.properties,
			baumid,
			baumnummer,
			pflanzjahr: jahr - 1,
			stammumfang: 18,
			kronendurchmesser: 2,
			daten_aus_vorjahr: jahr,
		},
	};
}

export function folgestand(features: Feature[], jahr: number): Feature[] {
	const nach = new Map(features.map((f) => [f.properties.baumnummer, f]));
	const hol = (nr: string): Feature => {
		const f = nach.get(nr);
		if (!f) throw new Error(`Baum ${nr} fehlt im Ausgangsstand`);
		return f;
	};
	const weg = new Set<string>([
		AENDERUNGEN.ersatzGleicherStandort,
		AENDERUNGEN.ersatzImUmkreis,
		...AENDERUNGEN.ohneErsatz,
	]);

	const neu: Feature[] = features
		.filter((f) => !weg.has(f.properties.baumnummer ?? ""))
		.map((f) => {
			const p = { ...f.properties, daten_aus_vorjahr: jahr };
			if (typeof p.stammumfang === "number" && p.stammumfang > 0) {
				p.stammumfang += 2;
			}
			let geometry = f.geometry;
			if (p.baumnummer === AENDERUNGEN.artGeaendert) {
				Object.assign(p, {
					art_latein: "Populus nigra 'Italica'",
					art_deutsch: "Pyramiden-Pappel",
				});
			}
			if (p.baumnummer === AENDERUNGEN.verschoben) {
				geometry = { ...f.geometry, coordinates: verschieben(f, 10) };
			}
			return { type: "Feature", geometry, properties: p } as Feature;
		});

	const a = hol(AENDERUNGEN.ersatzGleicherStandort);
	neu.push(
		jungbaum(a, NEUE_BAUMID, AENDERUNGEN.ersatzGleicherStandort.replace(/-1$/, "-2"), a.geometry.coordinates, jahr),
	);
	const b = hol(AENDERUNGEN.ersatzImUmkreis);
	neu.push(jungbaum(b, NEUE_BAUMID + 1, "H287-900-1", verschieben(b, 6), jahr));
	// Neupflanzung weit weg von jedem gefällten Baum
	const c = hol(AENDERUNGEN.ohneErsatz[0]);
	neu.push(jungbaum(c, NEUE_BAUMID + 2, "F123-901-1", verschieben(c, 400), jahr));
	return neu;
}

async function main(): Promise<void> {
	const [src, ziel] = process.argv.slice(2);
	if (!src || !ziel) throw new Error("Aufruf: kuenstlicher-stand.ts <stand.geojson.gz> <zielordner>");
	if (ziel.includes("data/snapshots")) throw new Error("data/snapshots/ ist nur für echte Stände");
	const fc = JSON.parse(gunzipSync(await readFile(src)).toString("utf8")) as { features: Feature[] };
	const meta = JSON.parse(await readFile(src.replace(/\.geojson\.gz$/, ".meta.json"), "utf8")) as {
		stichtag: string;
		filter?: unknown;
	};
	const jahr = Number(meta.stichtag.slice(0, 4)) + 1;
	const features = folgestand(fc.features, jahr);
	const roh = JSON.stringify({ type: "FeatureCollection", features });
	await mkdir(ziel, { recursive: true });
	const datei = basename(src);
	await writeFile(join(ziel, datei), gzipSync(roh));
	await writeFile(
		join(ziel, datei.replace(/\.geojson\.gz$/, ".meta.json")),
		JSON.stringify(
			{
				stichtag: `${jahr}-01-01`,
				abgerufen_am: new Date().toISOString(),
				quelle_url: `kuenstlich aus ${src}`,
				filter: meta.filter,
				anzahl: features.length,
				datei,
				sha256_ungepackt: createHash("sha256").update(roh).digest("hex"),
				erwartet: ERWARTET,
			},
			null,
			"\t",
		),
	);
	console.error(`${features.length} Bäume, Stand 1.1.${jahr} → ${ziel}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
	main().catch((err: unknown) => {
		console.error(err);
		process.exit(1);
	});
}
