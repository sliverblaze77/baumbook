/**
 * M0: sichert den aktuellen Stand des Hamburger Straßenbaumkatasters.
 *
 * Lädt alle Bäume (oder nur einen Stadtteil) über die OGC API Features,
 * schreibt sie als GeoJSON und legt eine Prüfsumme sowie Metadaten ab.
 *
 * Aufruf:
 *   node --experimental-strip-types harvester/src/snapshot.ts [--stadtteil Finkenwerder] [--out data/snapshots]
 */
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const BASE =
	"https://api.hamburg.de/datasets/v1/strassenbaumkataster/collections/strassenbaumkataster_hh/items";
const PAGE_SIZE = 10000;

interface Feature {
	type: "Feature";
	id: number | string;
	geometry: { type: string; coordinates: unknown };
	properties: Record<string, unknown> & {
		baumid: number;
		baumnummer?: string;
		stadtteil?: string;
		daten_aus_vorjahr: number | null;
	};
}

interface Page {
	numberReturned: number;
	numberMatched: number;
	features: Feature[];
}

function arg(name: string): string | undefined {
	const i = process.argv.indexOf(`--${name}`);
	return i >= 0 ? process.argv[i + 1] : undefined;
}

async function fetchPage(offset: number, stadtteil?: string): Promise<Page> {
	const url = new URL(BASE);
	url.searchParams.set("f", "json");
	url.searchParams.set("limit", String(PAGE_SIZE));
	url.searchParams.set("offset", String(offset));
	if (stadtteil) url.searchParams.set("stadtteil", stadtteil);
	for (let attempt = 1; ; attempt++) {
		const res = await fetch(url);
		if (res.ok) return (await res.json()) as Page;
		if (attempt >= 3) throw new Error(`${res.status} bei ${url}`);
		await new Promise((r) => setTimeout(r, 2000 * attempt));
	}
}

export async function loadAll(stadtteil?: string): Promise<Feature[]> {
	const features: Feature[] = [];
	let matched = Infinity;
	for (let offset = 0; offset < matched; offset += PAGE_SIZE) {
		const page = await fetchPage(offset, stadtteil);
		matched = page.numberMatched;
		features.push(...page.features);
		console.error(`  ${features.length} / ${matched}`);
		if (page.numberReturned === 0) break;
	}
	if (features.length !== matched) {
		throw new Error(`Erwartet ${matched} Bäume, erhalten ${features.length}`);
	}
	const ids = new Set(features.map((f) => f.properties.baumid));
	if (ids.size !== features.length) throw new Error("Doppelte baumid im Abruf");
	features.sort((a, b) => a.properties.baumid - b.properties.baumid);
	return features;
}

async function main(): Promise<void> {
	const stadtteil = arg("stadtteil");
	const outRoot = arg("out") ?? "data/snapshots";
	const abgerufenAm = new Date().toISOString();

	console.error(`Lade Kataster${stadtteil ? ` für ${stadtteil}` : " für Hamburg"} …`);
	const features = await loadAll(stadtteil);

	const jahre = new Set(features.map((f) => f.properties.daten_aus_vorjahr));
	if (jahre.size !== 1) throw new Error(`Uneinheitlicher Datenstand: ${[...jahre].join(", ")}`);
	const jahr = [...jahre][0];
	const stichtag = `${jahr}-01-01`;

	const name = stadtteil ? stadtteil.toLowerCase() : "hamburg";
	const dir = join(outRoot, stichtag);
	await mkdir(dir, { recursive: true });

	const geojson = JSON.stringify({ type: "FeatureCollection", features }) + "\n";
	const raw = Buffer.from(geojson, "utf8");
	const sha256 = createHash("sha256").update(raw).digest("hex");
	const file = `${name}.geojson.gz`;
	await writeFile(join(dir, file), gzipSync(raw, { level: 9 }));

	const meta = {
		stichtag,
		abgerufen_am: abgerufenAm,
		quelle_url: BASE,
		filter: stadtteil ? { stadtteil } : null,
		anzahl: features.length,
		datei: file,
		sha256_ungepackt: sha256,
	};
	await writeFile(join(dir, `${name}.meta.json`), JSON.stringify(meta, null, "\t") + "\n");
	console.error(`Gespeichert: ${join(dir, file)} (${features.length} Bäume, sha256 ${sha256})`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
	main().catch((err: unknown) => {
		console.error(err);
		process.exit(1);
	});
}
