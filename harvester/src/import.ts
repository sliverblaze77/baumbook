/**
 * M2: importiert einen gesicherten Kataster-Stand in das Baumbook-Datenmodell.
 *
 * Ablauf: Stand anlegen → Rohzeilen paketweise einfügen → Stand übernehmen
 * (Standorte und Bäume ableiten) → mit dem vorigen Stand vergleichen (M5: verschwunden,
 * Ersatz erkannt, Art geändert). Wiederholbar: ein erneuter Lauf ändert nichts.
 *
 * Umgebung: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 * Aufruf:
 *   node --experimental-strip-types harvester/src/import.ts data/snapshots/2026-01-01/hamburg.geojson.gz [--stadtteil Finkenwerder]
 *
 * Ohne --stadtteil werden Standorte und Bäume für alle Stadtteile abgeleitet.
 */
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";

const BATCH = 2000;

interface Meta {
	stichtag: string;
	abgerufen_am: string;
	quelle_url: string;
	anzahl: number;
	sha256_ungepackt: string;
}

function env(name: string): string {
	const v = process.env[name];
	if (!v) throw new Error(`Umgebungsvariable ${name} fehlt`);
	return v;
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
	const key = env("SUPABASE_SERVICE_ROLE_KEY");
	const res = await fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/${fn}`, {
		method: "POST",
		headers: {
			apikey: key,
			authorization: `Bearer ${key}`,
			"content-type": "application/json",
		},
		body: JSON.stringify(args),
	});
	const text = await res.text();
	if (!res.ok) throw new Error(`${fn}: ${res.status} ${text}`);
	return JSON.parse(text) as T;
}

export function chunks<T>(items: T[], size: number): T[][] {
	const out: T[][] = [];
	for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
	return out;
}

/** Alle Stadtteile eines Stands, '' für Bäume ohne Stadtteil. */
export function stadtteileIn(features: unknown[]): string[] {
	const namen = new Set<string>();
	for (const f of features) {
		const p = (f as { properties?: { stadtteil?: string } }).properties;
		namen.add(p?.stadtteil ?? "");
	}
	return [...namen].sort();
}

async function main(): Promise<void> {
	const file = process.argv[2];
	if (!file?.endsWith(".geojson.gz")) throw new Error("Pfad zu <gebiet>.geojson.gz fehlt");
	const i = process.argv.indexOf("--stadtteil");
	const stadtteil = i >= 0 ? process.argv[i + 1] : null;

	const meta = JSON.parse(
		await readFile(file.replace(/\.geojson\.gz$/, ".meta.json"), "utf8"),
	) as Meta;
	const fc = JSON.parse(gunzipSync(await readFile(file)).toString("utf8")) as {
		features: unknown[];
	};
	if (fc.features.length !== meta.anzahl) {
		throw new Error(`Datei hat ${fc.features.length} Bäume, Metadaten sagen ${meta.anzahl}`);
	}

	const snapshotId = await rpc<number>("kataster_snapshot_anlegen", {
		p_stichtag: meta.stichtag,
		p_abgerufen_am: meta.abgerufen_am,
		p_quelle_url: meta.quelle_url,
		p_anzahl: meta.anzahl,
		p_sha256: meta.sha256_ungepackt,
	});
	console.error(`Stand ${meta.stichtag} (id ${snapshotId}), ${meta.anzahl} Bäume`);

	let eingefuegt = 0;
	for (const batch of chunks(fc.features, BATCH)) {
		eingefuegt += await rpc<number>("kataster_versionen_einfuegen", {
			p_snapshot_id: snapshotId,
			p_features: batch,
		}).catch((err: Error) => {
			// Ein bereits abgeschlossener Stand ist kein Fehler: dann nur übernehmen.
			if (err.message.includes("abgeschlossen")) return 0;
			throw err;
		});
	}
	console.error(`  ${eingefuegt} neue Rohzeilen`);

	// Je Stadtteil übernehmen: ein Aufruf für ganz Hamburg würde die Zeitgrenze der API reißen.
	const stadtteile = stadtteil ? [stadtteil] : stadtteileIn(fc.features);
	const summe: Record<string, number> = {};
	for (const s of stadtteile) {
		const ergebnis = await rpc<Record<string, unknown>>("kataster_stand_uebernehmen", {
			p_snapshot_id: snapshotId,
			p_stadtteil: s,
		});
		for (const [k, v] of Object.entries(ergebnis)) {
			if (typeof v === "number" && k !== "zeilen_im_stand") summe[k] = (summe[k] ?? 0) + v;
		}
	}

	// M5: erst alle Stadtteile übernehmen, dann vergleichen, damit Nachfolger an Stadtteilgrenzen gefunden werden.
	const vergleich: Record<string, unknown> = {};
	for (const s of stadtteile) {
		const ergebnis = await rpc<Record<string, unknown>>("kataster_staende_vergleichen", {
			p_snapshot_id: snapshotId,
			p_stadtteil: s,
		});
		for (const [k, v] of Object.entries(ergebnis)) {
			if (typeof v === "number") vergleich[k] = ((vergleich[k] as number) ?? 0) + v;
			else if (k === "vergleich") vergleich[k] = v;
		}
	}
	console.log(
		JSON.stringify({ stichtag: meta.stichtag, stadtteile: stadtteile.length, ...summe, vergleich }),
	);
}

if (import.meta.url === `file://${process.argv[1]}`) {
	main().catch((err: unknown) => {
		console.error(err);
		process.exit(1);
	});
}
