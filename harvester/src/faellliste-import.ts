/**
 * M4: importiert die Fälllisten aus data/faelllisten/listen.json und ihre Zuordnung zu Bäumen.
 *
 * Grundlage der Zuordnung ist der gesicherte Kataster-Stand (wie im Abnahme-Test);
 * die Bäume müssen vorher mit import.ts in der Datenbank stehen.
 * Bereits importierte Listen (gleiche PDF-Prüfsumme) bleiben unberührt, damit
 * Prüfungen der Redaktion erhalten bleiben. Mit --ersetzen werden sie neu geschrieben.
 *
 * Umgebung: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 * Aufruf:
 *   node --experimental-strip-types harvester/src/faellliste-import.ts data/snapshots/2026-01-01/hamburg.geojson.gz [--ersetzen]
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { katasterBaeume, listenZuordnen } from "./faellliste.ts";

const ORDNER = new URL("../../data/faelllisten/", import.meta.url);

interface Liste {
	datei: string;
	bezirk: string;
	stand: string;
	liste: string;
	titel: string;
	quelle_url: string;
}

function env(name: string): string {
	const v = process.env[name];
	if (!v) throw new Error(`Umgebungsvariable ${name} fehlt`);
	return v;
}

async function rest<T>(method: string, pfad: string, body?: unknown): Promise<T> {
	const key = env("SUPABASE_SERVICE_ROLE_KEY");
	const res = await fetch(`${env("SUPABASE_URL")}/rest/v1/${pfad}`, {
		method,
		headers: {
			apikey: key,
			authorization: `Bearer ${key}`,
			"content-type": "application/json",
			prefer: "return=representation",
		},
		body: body === undefined ? undefined : JSON.stringify(body),
	});
	const text = await res.text();
	if (!res.ok) throw new Error(`${method} ${pfad}: ${res.status} ${text}`);
	return (text ? JSON.parse(text) : null) as T;
}

/** Text der Liste: die mitgelieferte .txt, sonst pdftotext -layout */
async function listenText(datei: string): Promise<string> {
	const txt = new URL(datei.replace(/\.pdf$/, ".txt"), ORDNER);
	if (existsSync(txt)) return readFile(txt, "utf8");
	return execFileSync("pdftotext", ["-layout", new URL(datei, ORDNER).pathname, "-"]).toString("utf8");
}

async function main(): Promise<void> {
	const stand = process.argv[2];
	if (!stand?.endsWith(".geojson.gz")) throw new Error("Pfad zum Kataster-Stand (.geojson.gz) fehlt");
	const ersetzen = process.argv.includes("--ersetzen");

	const listen = JSON.parse(await readFile(new URL("listen.json", ORDNER), "utf8")) as Liste[];
	const manuell = JSON.parse(await readFile(new URL("manuelle-zuordnungen.json", ORDNER), "utf8"));
	const baeume = katasterBaeume(JSON.parse(gunzipSync(await readFile(stand)).toString("utf8")));

	const dateien = await Promise.all(
		listen.map(async (l) => ({
			l,
			sha: createHash("sha256").update(await readFile(new URL(l.datei, ORDNER))).digest("hex"),
			text: await listenText(l.datei),
		})),
	);
	// Alle Listen gemeinsam zuordnen: ein Baum wird nur einmal vergeben.
	const ergebnis = listenZuordnen(
		dateien.map((d) => ({ stand: d.l.liste, text: d.text })),
		baeume,
		manuell,
		listen[0]?.bezirk,
	);

	for (const [i, { l, sha }] of dateien.entries()) {
		const vorhanden = await rest<{ id: number }[]>("GET", `felling_list?select=id&pdf_sha256=eq.${sha}`);
		if (vorhanden.length && !ersetzen) {
			console.error(`${l.titel}: schon importiert, übersprungen`);
			continue;
		}
		if (vorhanden.length) await rest("DELETE", `felling_list?id=eq.${vorhanden[0].id}`);

		const [liste] = await rest<{ id: number }[]>("POST", "felling_list", {
			bezirk: l.bezirk,
			stand: l.stand,
			titel: l.titel,
			quelle_url: l.quelle_url,
			pdf_sha256: sha,
		});
		const { eintraege, zuordnungen } = ergebnis[i];
		const ids = await rest<{ id: number }[]>(
			"POST",
			"felling_list_entry",
			eintraege.map((e) => ({ list_id: liste.id, ...e })),
		);
		// Einträge kommen in derselben Reihenfolge zurück; S-Einträge per Index wiederfinden.
		const idVon = new Map(eintraege.map((e, k) => [e, ids[k].id]));
		const nachText = new Map(eintraege.map((e) => [JSON.stringify(e), e]));

		const baumids = zuordnungen.flatMap((z) => z.baeume.map((b) => b.baum?.baumid).filter((x) => x !== undefined));
		const treeIds = new Map<number, string>();
		for (let k = 0; k < baumids.length; k += 100) {
			const teil = baumids.slice(k, k + 100);
			for (const t of await rest<{ id: string; baumid: number }[]>("GET", `tree?select=id,baumid&baumid=in.(${teil.join(",")})`)) {
				treeIds.set(t.baumid, t.id);
			}
		}

		const zeilen = zuordnungen.flatMap((z) => {
			const entry = nachText.get(JSON.stringify(z.eintrag)) ?? z.eintrag;
			return z.baeume.map((b) => {
				const treeId = b.baum ? treeIds.get(b.baum.baumid) : undefined;
				if (b.baum && !treeId) throw new Error(`Baum ${b.baum.baumnummer} fehlt in der Datenbank – erst import.ts ausführen`);
				const m = b.qualitaet === "manuell" ? manuell.find((x: { baumnummer: string }) => x.baumnummer === b.baum?.baumnummer) : null;
				return {
					entry_id: idVon.get(entry),
					position: b.position,
					baumart: b.baumart,
					stu: b.stu,
					stu_von: b.stu_von,
					stu_bis: b.stu_bis,
					anzahl: b.anzahl,
					strasse_kataster: b.strasse_kataster,
					tree_id: treeId ?? null,
					qualitaet: b.qualitaet,
					abweichung_cm: b.abweichung_cm,
					kandidaten: b.kandidaten,
					notiz: m?.notiz ?? null,
				};
			});
		});
		await rest("POST", "felling_match", zeilen);
		const n = zeilen.reduce((s, z) => s + z.anzahl, 0);
		console.error(`${l.titel}: ${eintraege.length} Einträge, ${zeilen.length} Zuordnungen (${n} Straßenbäume)`);
	}
}

if (import.meta.url === `file://${process.argv[1]}`) {
	main().catch((err: unknown) => {
		console.error(err);
		process.exit(1);
	});
}
