/**
 * Erzeugt alle Daten des Baumbooks als Dateien (statt Datenbank).
 *
 * Eingaben (alle im Repository):
 *   data/snapshots/<stichtag>/hamburg.geojson.gz   gesicherte Jahresstände, unverändert
 *   data/faelllisten/listen.json + PDFs/Texte      Fälllisten der Bezirke
 *   data/faelllisten/manuelle-zuordnungen.json     Entscheidungen der Redaktion mit Notiz
 *
 * Ausgaben (app/public/daten/):
 *   karte.geojson          Bäume des Gebiets für die Karte, mit Status, Ersatz und Fällliste
 *   baum/<baumid>.json     ein Blatt je Baum (Gebiet und alle Bäume auf einer Fällliste)
 *   baumnummern.json       Baumnummer → baumid, für /baum/<baumnummer>
 *   faellliste.json/.csv   alle Zeilen der Fälllisten mit Zuordnung
 *   bilanz.json/.csv       Bilanz je Stadtteil und Straße (F6)
 *   stand.json             Eingaben mit Prüfsummen, Vergleiche, Regeln
 *
 * Reine Funktion ohne Zustand: gleiche Eingaben ergeben byte-gleiche Dateien.
 * GitHub Actions prüft das bei jeder Änderung (npm run baumbuch:pruefen).
 *
 * Aufruf:
 *   node --experimental-strip-types harvester/src/baumbuch.ts [--ziel app/public/daten] [--gebiet Finkenwerder]
 *        [--stand <weiterer Stand .geojson.gz>]   z. B. ein künstlicher Teststand
 *        [--pruefen]                              nichts schreiben, nur vergleichen
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import {
	EINDEUTIG_BIS,
	MAX_ABWEICHUNG,
	NACHBAR_M,
	SPANNE_TOLERANZ,
	katasterBaeume,
	listenZuordnen,
	type Eintrag,
	type ManuelleZuordnung,
	type Qualitaet,
	type Zuordnung,
} from "./faellliste.ts";
import {
	ERSATZ_UMKREIS_M,
	VERSCHOBEN_AB_M,
	lebenslaeufe,
	standortKey,
	versionen,
	type Lebenslauf,
	type Stand,
	type Vergleich,
} from "./jahresstaende.ts";

const WURZEL = new URL("../../", import.meta.url);

export interface ListenMeta {
	datei: string;
	bezirk: string;
	stand: string;
	liste: string;
	titel: string;
	quelle_url: string;
}

export interface StandMeta {
	stichtag: string;
	quelle_url: string;
	anzahl: number;
	sha256_ungepackt: string;
	filter?: { stadtteil?: string } | null;
}

export interface Eingaben {
	staende: { meta: StandMeta; stand: Stand; features: unknown[] }[];
	listen: { meta: ListenMeta; text: string; sha256: string }[];
	manuell: (ManuelleZuordnung & { liste: string })[];
	gebiet: string;
}

export interface FaelllisteZeile {
	match_id: number;
	list_id: number;
	liste: string;
	stand: string;
	bezirk: string;
	stadtteil: string;
	nr: number | null;
	strasse_roh: string;
	schadbild: string | null;
	ersatz_roh: string | null;
	ersatz_zugesagt: number | null;
	position: number;
	baumart: string | null;
	stu: number | null;
	stu_von: number | null;
	stu_bis: number | null;
	anzahl: number;
	strasse_kataster: string | null;
	qualitaet: Qualitaet;
	abweichung_cm: number | null;
	kandidaten: number | null;
	geprueft: boolean;
	notiz: string | null;
	baumid: number | null;
	baumnummer: string | null;
	kataster_art: string | null;
	kataster_stammumfang: number | null;
	baum_status: string | null;
	ersatz_erkannt: boolean;
}

export interface BilanzZeile {
	bezirk: string;
	stadtteil: string;
	strasse: string;
	faellungen: number;
	ersatz_zugesagt: number;
	altbaum_steht: number;
	gefaellt: number;
	ersatz_erkannt: number;
	differenz: number;
	listen: string;
}

/** Zuordnungen, die als „steht auf der Fällliste“ gelten */
export function zuordnungGilt(q: Qualitaet): boolean {
	return q === "eindeutig" || q === "wahrscheinlich" || q === "manuell";
}

/** Zugesagter Ersatz einer Zuordnung (eine Zeile kann mehrere Bäume und „1x ja u. 2x nein“ enthalten) */
export function ersatzZugesagt(e: Eintrag, anzahl: number): number | null {
	if (e.ersatz_anzahl_ja === null) return null;
	if (e.ersatz_anzahl_ja >= (e.stueck ?? 1)) return anzahl;
	return Math.min(anzahl, e.ersatz_anzahl_ja);
}

const vergleichDe = (a: string, b: string) => a.localeCompare(b, "de");

export function faelllisteZeilen(
	eingaben: Pick<Eingaben, "listen" | "manuell">,
	zuordnung: ReturnType<typeof listenZuordnen>,
	baeume: Map<number, Lebenslauf>,
): FaelllisteZeile[] {
	const zeilen: FaelllisteZeile[] = [];
	for (const [i, l] of eingaben.listen.entries()) {
		for (const { eintrag, baeume: zu } of zuordnung[i].zuordnungen) {
			for (const z of zu as Zuordnung[]) {
				const b = z.baum ? baeume.get(z.baum.baumid) : undefined;
				const m = z.geprueft
					? eingaben.manuell.find(
							(x) => x.liste === l.meta.liste && x.strasse_roh === eintrag.strasse_roh && x.stu === z.stu,
						)
					: undefined;
				zeilen.push({
					match_id: zeilen.length + 1,
					list_id: i + 1,
					liste: l.meta.titel,
					stand: l.meta.stand,
					bezirk: l.meta.bezirk,
					stadtteil: eintrag.stadtteil,
					nr: eintrag.nr,
					strasse_roh: eintrag.strasse_roh,
					schadbild: eintrag.schadbild || null,
					ersatz_roh: eintrag.ersatz_roh || null,
					ersatz_zugesagt: ersatzZugesagt(eintrag, z.anzahl),
					position: z.position,
					baumart: z.baumart || null,
					stu: z.stu,
					stu_von: z.stu_von,
					stu_bis: z.stu_bis,
					anzahl: z.anzahl,
					strasse_kataster: z.strasse_kataster,
					qualitaet: z.qualitaet,
					abweichung_cm: z.abweichung_cm,
					kandidaten: z.kandidaten,
					geprueft: z.geprueft === true,
					notiz: m?.notiz ?? null,
					baumid: z.baum?.baumid ?? null,
					baumnummer: z.baum?.baumnummer || null,
					kataster_art: b?.aktuell.art_deutsch ?? null,
					kataster_stammumfang: b?.aktuell.stammumfang ?? null,
					baum_status: b?.status ?? null,
					ersatz_erkannt: b ? b.nachfolger !== null : false,
				});
			}
		}
	}
	return zeilen;
}

export function bilanz(zeilen: FaelllisteZeile[]): BilanzZeile[] {
	const gruppen = new Map<string, FaelllisteZeile[]>();
	for (const z of zeilen) {
		const strasse = z.strasse_kataster ?? z.strasse_roh;
		const key = JSON.stringify([z.bezirk, z.stadtteil, strasse]);
		if (!gruppen.has(key)) gruppen.set(key, []);
		gruppen.get(key)?.push(z);
	}
	return [...gruppen]
		.map(([key, g]) => {
			const [bezirk, stadtteil, strasse] = JSON.parse(key) as string[];
			const zugesagt = g.reduce((s, z) => s + (z.ersatz_zugesagt ?? 0), 0);
			const erkannt = g.filter((z) => z.ersatz_erkannt).length;
			return {
				bezirk,
				stadtteil,
				strasse,
				faellungen: g.reduce((s, z) => s + z.anzahl, 0),
				ersatz_zugesagt: zugesagt,
				altbaum_steht: g.filter((z) => z.baum_status === "aktiv").length,
				gefaellt: g.filter((z) => z.baum_status === "verschwunden").length,
				ersatz_erkannt: erkannt,
				differenz: zugesagt - erkannt,
				listen: [...new Set(g.map((z) => z.liste))].sort(vergleichDe).join(", "),
			};
		})
		.sort((a, b) => vergleichDe(a.stadtteil, b.stadtteil) || vergleichDe(a.strasse, b.strasse));
}

function csvFeld(wert: unknown): string {
	const s = wert === null || wert === undefined ? "" : String(wert);
	return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV mit Semikolon und BOM, damit Excel Umlaute erkennt */
export function csv<T extends object>(zeilen: T[], spalten: [keyof T, string][]): string {
	const text = [
		spalten.map(([, k]) => csvFeld(k)).join(";"),
		...zeilen.map((z) => spalten.map(([s]) => csvFeld(z[s])).join(";")),
	];
	return `\uFEFF${text.join("\r\n")}\r\n`;
}

/** Ein Blatt je Baum, Felder wie bisher die Sicht tree_page */
export function blatt(b: Lebenslauf, baeume: Map<number, Lebenslauf>, faellliste: FaelllisteZeile[]) {
	const v = b.aktuell;
	const vg = b.vorgaenger !== null ? baeume.get(b.vorgaenger) : undefined;
	const ng = b.nachfolger !== null ? baeume.get(b.nachfolger) : undefined;
	return {
		id: String(b.baumid),
		baumid: b.baumid,
		baumnummer: v.baumnummer,
		art_deutsch: v.art_deutsch,
		art_latein: v.art_latein,
		gattung_deutsch: v.gattung_deutsch,
		gattung_latein: v.gattung_latein,
		pflanzjahr: v.pflanzjahr,
		stammumfang: v.stammumfang,
		kronendurchmesser: v.kronendurchmesser,
		status: b.status,
		erstmals_im_stand: b.erstmals_im_stand,
		zuletzt_im_stand: b.zuletzt_im_stand,
		lng: v.lng,
		lat: v.lat,
		standort_key: standortKey(v.baumnummer),
		strasse: v.strasse,
		hausnummer: v.hausnummer,
		stadtteil: v.stadtteil,
		jahresstaende: b.jahresstaende,
		vorgaenger_baumnummer: vg?.aktuell.baumnummer ?? null,
		vorgaenger_art: vg?.aktuell.art_deutsch ?? null,
		nachfolger_baumnummer: ng?.aktuell.baumnummer ?? null,
		nachfolger_art: ng?.aktuell.art_deutsch ?? null,
		ereignisse: b.ereignisse,
		faellliste: faellliste.filter((z) => z.baumid === b.baumid && zuordnungGilt(z.qualitaet)),
	};
}

function kartenBaum(b: Lebenslauf, aufListe: boolean, jahr: number) {
	const v = b.aktuell;
	return {
		type: "Feature",
		id: b.baumid,
		geometry: { type: "Point", coordinates: [v.lng, v.lat] },
		properties: {
			id: String(b.baumid),
			baumnummer: v.baumnummer ?? "",
			gattung: v.gattung_deutsch ?? "",
			art: v.art_deutsch ?? "",
			pflanzjahr: v.pflanzjahr,
			stammumfang: v.stammumfang,
			status: b.status,
			ersatz: b.vorgaenger !== null,
			faellliste: aufListe,
			age: v.pflanzjahr ? Math.max(0, jahr - v.pflanzjahr) : "",
			krone: v.kronendurchmesser,
			// Felder, die die Gieß-den-Kiez-Stile erwarten
			district: v.bezirk ?? "",
			total_water_sum_liters: 0,
			watering_sum: 0,
			is_adopted_by_users: "False",
		},
	};
}

/** Alle Ausgabedateien: Pfad (relativ zum Ziel) → Inhalt */
export function baumbuch(e: Eingaben): Map<string, string> {
	const { baeume, vergleiche } = lebenslaeufe(e.staende.map((s) => s.stand));

	// Fälllisten gegen den jüngsten Stand vor der Liste zuordnen (sonst den ältesten)
	const fuerListe = (stand: string) =>
		[...e.staende]
			.filter((s) => !s.meta.filter?.stadtteil)
			.sort((a, b) => b.meta.stichtag.localeCompare(a.meta.stichtag))
			.find((s) => s.meta.stichtag <= stand) ?? e.staende[0];
	const basis = fuerListe(e.listen[0]?.meta.stand ?? "9999");
	const zuordnung = listenZuordnen(
		e.listen.map((l) => ({ stand: l.meta.liste, text: l.text })),
		katasterBaeume({ features: basis.features as never }),
		e.manuell,
		e.listen[0]?.meta.bezirk,
	);
	const zeilen = faelllisteZeilen(e, zuordnung, baeume);
	const aufListe = new Set(zeilen.filter((z) => z.baumid !== null && zuordnungGilt(z.qualitaet)).map((z) => z.baumid));

	const letzter = [...e.staende].sort((a, b) => b.meta.stichtag.localeCompare(a.meta.stichtag))[0];
	const jahr = Number(letzter.meta.stichtag.slice(0, 4));
	const imGebiet = [...baeume.values()]
		.filter((b) => b.aktuell.stadtteil === e.gebiet)
		.sort((a, b) => a.baumid - b.baumid);

	const dateien = new Map<string, string>();
	const json = (x: unknown) => `${JSON.stringify(x)}\n`;

	dateien.set(
		"karte.geojson",
		json({ type: "FeatureCollection", features: imGebiet.map((b) => kartenBaum(b, aufListe.has(b.baumid), jahr)) }),
	);

	const mitBlatt = new Map<number, Lebenslauf>(imGebiet.map((b) => [b.baumid, b]));
	for (const z of zeilen) {
		const b = z.baumid !== null ? baeume.get(z.baumid) : undefined;
		if (b) mitBlatt.set(b.baumid, b);
	}
	// Vorgänger und Nachfolger verlinken einander, also auch ihre Blätter
	for (const b of [...mitBlatt.values()]) {
		for (const id of [b.vorgaenger, b.nachfolger]) {
			const x = id !== null ? baeume.get(id) : undefined;
			if (x) mitBlatt.set(x.baumid, x);
		}
	}
	const nummern: Record<string, number> = {};
	for (const b of [...mitBlatt.values()].sort((a, b) => a.baumid - b.baumid)) {
		dateien.set(`baum/${b.baumid}.json`, json(blatt(b, baeume, zeilen)));
		if (b.aktuell.baumnummer) nummern[b.aktuell.baumnummer] = b.baumid;
	}
	dateien.set("baumnummern.json", json(nummern));

	dateien.set("faellliste.json", json(zeilen));
	dateien.set(
		"faellliste.csv",
		csv(zeilen, [
			["liste", "Liste"],
			["stadtteil", "Stadtteil"],
			["nr", "Nr."],
			["strasse_roh", "Straße (Liste)"],
			["baumart", "Baumart"],
			["stu", "Stammumfang"],
			["stu_von", "Stammumfang von"],
			["stu_bis", "Stammumfang bis"],
			["anzahl", "Bäume"],
			["schadbild", "Fällgrund"],
			["ersatz_roh", "Ersatz (Liste)"],
			["ersatz_zugesagt", "Ersatz zugesagt"],
			["qualitaet", "Zuordnung"],
			["baumnummer", "Baumnummer"],
			["abweichung_cm", "Abweichung cm"],
			["kandidaten", "Kandidaten"],
			["notiz", "Notiz der Redaktion"],
			["baum_status", "Status im Kataster"],
			["ersatz_erkannt", "Ersatz erkannt"],
		]),
	);

	const b = bilanz(zeilen);
	dateien.set("bilanz.json", json(b));
	dateien.set(
		"bilanz.csv",
		csv(b, [
			["bezirk", "Bezirk"],
			["stadtteil", "Stadtteil"],
			["strasse", "Straße"],
			["faellungen", "Fällungen"],
			["ersatz_zugesagt", "Ersatz zugesagt"],
			["altbaum_steht", "Altbaum steht"],
			["gefaellt", "Gefällt"],
			["ersatz_erkannt", "Ersatz erkannt"],
			["differenz", "Differenz"],
			["listen", "Listen"],
		]),
	);

	dateien.set(
		"stand.json",
		json({
			gebiet: e.gebiet,
			baeume_im_gebiet: imGebiet.length,
			staende: e.staende
				.map((s) => ({
					stichtag: s.meta.stichtag,
					stadtteil: s.meta.filter?.stadtteil ?? null,
					anzahl: s.meta.anzahl,
					sha256: s.meta.sha256_ungepackt,
					quelle_url: s.meta.quelle_url,
				}))
				.sort((x, y) => x.stichtag.localeCompare(y.stichtag)),
			faelllisten: e.listen.map((l) => ({
				titel: l.meta.titel,
				stand: l.meta.stand,
				bezirk: l.meta.bezirk,
				sha256: l.sha256,
				quelle_url: l.meta.quelle_url,
			})),
			zuordnung_gegen_stand: basis.meta.stichtag,
			manuelle_zuordnungen: e.manuell.length,
			vergleiche: vergleiche as Vergleich[],
			regeln: {
				ersatz_umkreis_m: ERSATZ_UMKREIS_M,
				verschoben_ab_m: VERSCHOBEN_AB_M,
				max_abweichung_cm: MAX_ABWEICHUNG,
				eindeutig_bis_cm: EINDEUTIG_BIS,
				spanne_toleranz_cm: SPANNE_TOLERANZ,
				nachbar_m: NACHBAR_M,
			},
		}),
	);
	return dateien;
}

// ---------------------------------------------------------------- Einlesen und Schreiben

async function standLesen(pfad: string) {
	const meta = JSON.parse(await readFile(pfad.replace(/\.geojson\.gz$/, ".meta.json"), "utf8")) as StandMeta;
	const fc = JSON.parse(gunzipSync(await readFile(pfad)).toString("utf8")) as { features: never[] };
	if (fc.features.length !== meta.anzahl) {
		throw new Error(`${pfad}: ${fc.features.length} Bäume, Metadaten sagen ${meta.anzahl}`);
	}
	return {
		meta,
		features: fc.features,
		stand: { stichtag: meta.stichtag, stadtteil: meta.filter?.stadtteil ?? null, baeume: versionen(fc) },
	};
}

export async function eingabenLesen(gebiet: string, weitere: string[] = []): Promise<Eingaben> {
	const snap = new URL("data/snapshots/", WURZEL);
	const tage = (await readdir(snap)).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
	const pfade = tage.map((t) => new URL(`${t}/hamburg.geojson.gz`, snap).pathname).filter((p) => existsSync(p));
	const staende = await Promise.all([...pfade, ...weitere].map(standLesen));

	const ordner = new URL("data/faelllisten/", WURZEL);
	const listenMeta = JSON.parse(await readFile(new URL("listen.json", ordner), "utf8")) as ListenMeta[];
	const listen = await Promise.all(
		listenMeta.map(async (meta) => {
			const pdf = new URL(meta.datei, ordner);
			const txt = new URL(meta.datei.replace(/\.pdf$/, ".txt"), ordner);
			const text = existsSync(txt)
				? await readFile(txt, "utf8")
				: execFileSync("pdftotext", ["-layout", pdf.pathname, "-"]).toString("utf8");
			return { meta, text, sha256: createHash("sha256").update(await readFile(pdf)).digest("hex") };
		}),
	);
	const manuell = JSON.parse(await readFile(new URL("manuelle-zuordnungen.json", ordner), "utf8"));
	return { staende, listen, manuell, gebiet };
}

function arg(name: string): string | undefined {
	const i = process.argv.indexOf(name);
	return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main(): Promise<void> {
	const ziel = arg("--ziel") ?? new URL("app/public/daten", WURZEL).pathname;
	const gebiet = arg("--gebiet") ?? "Finkenwerder";
	const weitere = process.argv.flatMap((a, i) => (a === "--stand" ? [process.argv[i + 1]] : []));
	const dateien = baumbuch(await eingabenLesen(gebiet, weitere));

	if (process.argv.includes("--pruefen")) {
		const abweichend: string[] = [];
		for (const [pfad, inhalt] of dateien) {
			const datei = join(ziel, pfad);
			if (!existsSync(datei) || (await readFile(datei, "utf8")) !== inhalt) abweichend.push(pfad);
		}
		const vorhanden = existsSync(join(ziel, "baum")) ? await readdir(join(ziel, "baum")) : [];
		const zuviel = vorhanden.filter((f) => !dateien.has(`baum/${f}`));
		if (abweichend.length || zuviel.length) {
			console.error(`Veröffentlichte Daten weichen ab: ${[...abweichend, ...zuviel].slice(0, 10).join(", ")}`);
			process.exit(1);
		}
		console.error(`${dateien.size} Dateien stimmen mit den Rohdaten überein.`);
		return;
	}

	await rm(join(ziel, "baum"), { recursive: true, force: true });
	await mkdir(join(ziel, "baum"), { recursive: true });
	for (const [pfad, inhalt] of dateien) await writeFile(join(ziel, pfad), inhalt);
	console.error(`${dateien.size} Dateien → ${ziel}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
	main().catch((err: unknown) => {
		console.error(err);
		process.exit(1);
	});
}
