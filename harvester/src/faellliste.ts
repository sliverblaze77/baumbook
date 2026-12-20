/**
 * M4: Fälllisten des Bezirksamts Hamburg-Mitte lesen und Straßenbäumen zuordnen (F4–F6).
 *
 * Reine Funktionen ohne Datenbank, damit der Abgleich mit der Vorarbeit testbar bleibt.
 * Eingabe ist der Text von `pdftotext -layout`.
 */

export type Kennung = string;

export interface Eintrag {
	stadtteil: string;
	nr: number | null;
	kennung: Kennung;
	strasse_roh: string;
	baumart_roh: string;
	stueck: number | null;
	stu_roh: string;
	schadbild: string;
	ersatz_roh: string;
	ersatz_anzahl_ja: number | null;
}

/** Ein Baum aus einer Listenzeile, oder eine Spanne für mehrere Bäume */
export interface ListenBaum {
	position: number;
	baumart: string;
	stu: number | null;
	stu_von: number | null;
	stu_bis: number | null;
	anzahl: number;
}

export interface KatasterBaum {
	baumid: number;
	baumnummer: string;
	strasse: string;
	hausnummer: string;
	gattung_latein: string;
	art_deutsch: string;
	stammumfang: number | null;
	bezirk: string;
	lng: number;
	lat: number;
}

/** Abstand in Metern (Näherung für kurze Strecken) */
export function meter(a: { lng: number; lat: number }, b: { lng: number; lat: number }): number {
	const dy = (a.lat - b.lat) * 111_320;
	const dx = (a.lng - b.lng) * 111_320 * Math.cos((a.lat * Math.PI) / 180);
	return Math.hypot(dx, dy);
}

/** Nachbar am selben Standort: so nah an einem per Hausnummer bestätigten Baum */
export const NACHBAR_M = 25;

export type Qualitaet =
	| "eindeutig"
	| "wahrscheinlich"
	| "mehrdeutig"
	| "nur_strasse"
	| "kein_treffer"
	| "manuell";

export interface Zuordnung extends ListenBaum {
	strasse_kataster: string | null;
	baum: KatasterBaum | null;
	qualitaet: Qualitaet;
	abweichung_cm: number | null;
	kandidaten: number;
	/** von der Redaktion festgelegt (manuelle-zuordnungen.json) */
	geprueft?: boolean;
}

// ---------------------------------------------------------------- Text lesen

const ZEILE =
	/^\s*(\d{1,3})?\s*(KGV|KgV|G,\s*I|[A-Z])\s{1,}(?=\S)(.*)$/;

/** Teilt die Spalten einer Zeile an mindestens zwei Leerzeichen. */
function spalten(text: string): string[] {
	return text
		.trim()
		.split(/\s{2,}/)
		.map((s) => s.trim())
		.filter(Boolean);
}

export function ersatzAnzahlJa(roh: string, stueck: number | null): number | null {
	const t = roh.trim().toLowerCase();
	const n = /^(\d+)\s*x\s*ja/.exec(t);
	if (n) return Number(n[1]);
	if (/^j(a)?\b/.test(t)) return stueck;
	if (t.startsWith("nein")) return 0;
	return null;
}

/** Liest alle Einträge einer Fällliste. Leerzeilen, Köpfe und Erläuterungen fallen weg. */
export function eintraegeLesen(text: string): Eintrag[] {
	const zeilen = text.split(/\r?\n/);
	const out: Eintrag[] = [];
	let stadtteil = "";
	let offen: { e: Eintrag; felder: string[] } | null = null;

	const abschliessen = () => {
		if (!offen) return;
		const f = offen.felder;
		const e = offen.e;
		e.strasse_roh = f[0] ?? "";
		e.baumart_roh = f[1] ?? "";
		e.stueck = f[2] && /^\d+$/.test(f[2]) ? Number(f[2]) : null;
		e.stu_roh = f[3] ?? "";
		e.ersatz_roh = f.length >= 6 ? f[f.length - 1] : "";
		e.schadbild = f.length >= 6 ? f.slice(4, -1).join(" ") : (f[4] ?? "");
		e.ersatz_anzahl_ja = ersatzAnzahlJa(e.ersatz_roh, e.stueck);
		out.push(e);
		offen = null;
	};

	for (let i = 0; i < zeilen.length; i++) {
		const z = zeilen[i];
		const t = z.trim();
		if (!t) continue;
		if (/^Nr\./.test(t)) continue;
		if (/^(Erläuterung|G = |F = |P = |Baumfällungen|Zeit-Kleingärten|Regionalausschüsse)/.test(t)) {
			abschliessen();
			continue;
		}
		// Stadtteil: eine Zeile, auf die (nach Leerzeilen) der Spaltenkopf folgt
		const naechste = zeilen.slice(i + 1).find((x) => x.trim());
		if (naechste && /^\s*Nr\./.test(naechste)) {
			abschliessen();
			stadtteil = t;
			continue;
		}
		const m = ZEILE.exec(z);
		if (m) {
			abschliessen();
			offen = {
				e: {
					stadtteil,
					nr: m[1] ? Number(m[1]) : null,
					kennung: m[2].replace(/\s+/g, " ").toUpperCase(),
					strasse_roh: "",
					baumart_roh: "",
					stueck: null,
					stu_roh: "",
					schadbild: "",
					ersatz_roh: "",
					ersatz_anzahl_ja: null,
				},
				felder: spalten(m[3]),
			};
			continue;
		}
		// Fortsetzungszeile: fehlende Spalten auffüllen
		if (offen) offen.felder.push(...spalten(t));
	}
	abschliessen();
	return out;
}

// ---------------------------------------------------------------- Bäume je Zeile

const ARTEN_KORREKTUR: Record<string, string> = {
	eschen: "Esche",
	birken: "Birke",
	linden: "Linde",
	eichen: "Eiche",
	robinien: "Robinie",
	kugelrobinien: "Kugelrobinie",
	patane: "Platane",
	mamutbaum: "Mammutbaum",
	roninie: "Robinie",
};

export function baumartNormalisieren(roh: string): string {
	const t = roh.trim();
	return ARTEN_KORREKTUR[t.toLowerCase()] ?? t;
}

/** Zerlegt eine Listenzeile in einzelne Bäume. Spannen für mehrere Bäume bleiben eine Zeile. */
export function baeumeDerZeile(e: Eintrag): ListenBaum[] {
	const stueck = e.stueck ?? 1;
	const arten = e.baumart_roh
		.split(/\s*(?:,|\bu\.|\bund\b|\bun\b)\s*/)
		.map(baumartNormalisieren)
		.filter(Boolean);
	const roh = e.stu_roh.replace(/\s+/g, " ").trim();
	const spanne = /^(\d+)\s*[-–]\s*(\d+)$/.exec(roh);
	const werte = (roh.match(/\d+/g) ?? []).map(Number);

	if (stueck > 1 && (spanne || werte.length !== stueck)) {
		const von = Math.min(...werte);
		const bis = Math.max(...werte);
		return [{ position: 1, baumart: arten[0] ?? "", stu: null, stu_von: von, stu_bis: bis, anzahl: stueck }];
	}
	if (stueck === 1) {
		// mehrstämmig oder Doppelangabe: der erste Wert zählt
		return [{ position: 1, baumart: arten[0] ?? "", stu: werte[0] ?? null, stu_von: null, stu_bis: null, anzahl: 1 }];
	}
	return werte.map((stu, i) => ({
		position: i + 1,
		baumart: arten.length === werte.length ? arten[i] : (arten[0] ?? ""),
		stu,
		stu_von: null,
		stu_bis: null,
		anzahl: 1,
	}));
}

// ---------------------------------------------------------------- Straße und Gattung

/** Abweichende Schreibweisen der Listen (Anhang des Konzepts). null: nicht im Kataster. */
export const STRASSEN_ALIAS: Record<string, string | null> = {
	"Wendestraße": "Wendenstraße",
	"Wikingerstraße": "Wikingstraße",
	"Finkenwerden Landscheideweg": "Finkenwerder Landscheideweg",
	"Billhohner Deich": "Billhorner Deich",
	"Gustav-Klimt-Straße": "Gustav-Klimt-Weg",
	"Heidblöck": "Heideblöck",
	"Barsbüttler Weg": "Barsbütteler Weg",
	"Feininger Straße": "Feiningerstraße",
	"Zeidler Straße": "Zeidlerstraße",
	"Stormanstraße": null,
};

export const GATTUNGEN: Record<string, string[]> = {
	Linde: ["Tilia"],
	Ahorn: ["Acer"],
	Bergahorn: ["Acer"],
	Silberahorn: ["Acer"],
	Eiche: ["Quercus"],
	Kirsche: ["Prunus"],
	Zierkirsche: ["Prunus"],
	Mehlbeere: ["Sorbus"],
	Birke: ["Betula"],
	Esche: ["Fraxinus"],
	Pappel: ["Populus"],
	Ulme: ["Ulmus"],
	Robinie: ["Robinia"],
	Kugelrobinie: ["Robinia"],
	Amberbaum: ["Liquidambar"],
	Kastanie: ["Aesculus"],
	Erle: ["Alnus"],
	Baumhasel: ["Corylus"],
	Weide: ["Salix"],
	Hainbuche: ["Carpinus"],
	Kiefer: ["Pinus"],
	Platane: ["Platanus"],
	Mammutbaum: ["Metasequoia", "Sequoiadendron"],
	Buche: ["Fagus"],
};

/** Straßenname und Hausnummer aus der Listenspalte, z. B. "Neßdeich g36" → Neßdeich, g36 */
export function strasseTeilen(roh: string): { name: string; hausnummer: string | null } {
	let t = roh.split(/\s+\/\s+|,/)[0].trim();
	const hn = /\s+((?:ggü\.?\s*|g)?\d+[a-z]?(?:\s*(?:-|u\.)\s*\d+[a-z]?)*)$/i.exec(t);
	let hausnummer: string | null = null;
	if (hn) {
		hausnummer = hn[1];
		t = t.slice(0, hn.index).trim();
	}
	return { name: t, hausnummer };
}

function schluessel(s: string): string {
	return s
		.toLowerCase()
		.replace(/ß/g, "ss")
		.replace(/strasse\b/g, "str")
		.replace(/[^a-zäöü0-9]/g, "");
}

function hausnummerSchluessel(s: string): string {
	return s.toLowerCase().replace(/[\s.]/g, "");
}

/** Findet den Straßennamen des Katasters: exakt, normalisiert oder über die Alias-Liste. */
export function strasseImKataster(name: string, strassen: ReadonlySet<string>): string | null {
	if (strassen.has(name)) return name;
	if (name in STRASSEN_ALIAS) return STRASSEN_ALIAS[name];
	const k = schluessel(name);
	for (const s of strassen) if (schluessel(s) === k) return s;
	// Tippfehler: höchstens zwei Zeichen Abstand, und nur eine Straße so nah
	const nah = [...strassen].filter((s) => abstand(schluessel(s), k) <= 2);
	return nah.length === 1 ? nah[0] : null;
}

/** Levenshtein-Abstand */
export function abstand(a: string, b: string): number {
	if (Math.abs(a.length - b.length) > 2) return 99;
	let vorher = Array.from({ length: b.length + 1 }, (_, j) => j);
	for (let i = 1; i <= a.length; i++) {
		const jetzt = [i];
		for (let j = 1; j <= b.length; j++) {
			jetzt[j] = Math.min(
				vorher[j] + 1,
				jetzt[j - 1] + 1,
				vorher[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
			);
		}
		vorher = jetzt;
	}
	return vorher[b.length];
}

// ---------------------------------------------------------------- Zuordnen

export const MAX_ABWEICHUNG = 12;
export const EINDEUTIG_BIS = 3;
/** Spannen: passende Bäume der Straße mit diesem Spielraum zählen */
export const SPANNE_TOLERANZ = 5;
const HAUSNUMMER_BONUS = 5;

export interface Index {
	strassen: Set<string>;
	nachStrasse: Map<string, KatasterBaum[]>;
}

export function indexBauen(baeume: KatasterBaum[], bezirk: string): Index {
	const nachStrasse = new Map<string, KatasterBaum[]>();
	for (const b of baeume) {
		if (b.bezirk !== bezirk || !b.strasse) continue;
		const liste = nachStrasse.get(b.strasse) ?? [];
		liste.push(b);
		nachStrasse.set(b.strasse, liste);
	}
	return { strassen: new Set(nachStrasse.keys()), nachStrasse };
}

/**
 * Ordnet alle S-Einträge zu. Jeder Katasterbaum wird höchstens einmal vergeben;
 * `vergeben` gilt über mehrere Listen hinweg, wenn es weitergereicht wird.
 */
/** Von der Redaktion geprüfte Zuordnung einer Listenzeile */
export interface ManuelleZuordnung {
	strasse_roh: string;
	stu: number;
	/** null: die Redaktion hat geprüft, es gibt keinen passenden Baum */
	baumnummer: string | null;
	notiz?: string;
}

export function zuordnen(
	eintraege: Eintrag[],
	index: Index,
	vergeben: Set<number> = new Set(),
	manuell: ManuelleZuordnung[] = [],
): { eintrag: Eintrag; baeume: Zuordnung[] }[] {
	const alle = [...index.nachStrasse.values()].flat();
	const vorgabe = new Map<string, KatasterBaum | null>();
	for (const m of manuell) {
		if (m.baumnummer === null) {
			vorgabe.set(`${m.strasse_roh}|${m.stu}`, null);
			continue;
		}
		const b = alle.find((x) => x.baumnummer === m.baumnummer);
		if (!b) throw new Error(`Manuelle Zuordnung: Baumnummer ${m.baumnummer} nicht im Kataster`);
		vorgabe.set(`${m.strasse_roh}|${m.stu}`, b);
		vergeben.add(b.baumid);
	}
	return eintraege
		.filter((e) => e.kennung === "S")
		.map((eintrag) => {
			const { name, hausnummer } = strasseTeilen(eintrag.strasse_roh);
			const strasse = strasseImKataster(name, index.strassen);
			const inStrasse = strasse ? (index.nachStrasse.get(strasse) ?? []) : [];
			const hnListe = hausnummer
				? (hausnummer.match(/(?:ggü\.?\s*|g)?\d+[a-z]?/gi) ?? []).map(hausnummerSchluessel)
				: [];

			const baeume = baeumeDerZeile(eintrag).map((lb): Zuordnung & { hn?: boolean } => {
				const gattungen = GATTUNGEN[lb.baumart] ?? [];
				const gleicheGattung = inStrasse.filter((b) => gattungen.includes(b.gattung_latein));
				const basis = { ...lb, strasse_kataster: strasse, baum: null, abweichung_cm: null };

				if (lb.stu === null) {
					const von = (lb.stu_von ?? 0) - SPANNE_TOLERANZ;
					const bis = (lb.stu_bis ?? 0) + SPANNE_TOLERANZ;
					const passend = gleicheGattung.filter(
						(b) => b.stammumfang !== null && b.stammumfang >= von && b.stammumfang <= bis,
					);
					return { ...basis, qualitaet: strasse ? "nur_strasse" : "kein_treffer", kandidaten: passend.length };
				}

				const stu = lb.stu;
				const fest = vorgabe.get(`${eintrag.strasse_roh}|${stu}`);
				if (fest === null) {
					return { ...basis, qualitaet: "kein_treffer", kandidaten: 0, geprueft: true };
				}
				if (fest) {
					return {
						...basis,
						baum: fest,
						abweichung_cm: fest.stammumfang === null ? null : Math.abs(fest.stammumfang - stu),
						qualitaet: "manuell",
						kandidaten: 1,
						geprueft: true,
					};
				}
				const kandidaten = gleicheGattung
					.filter((b) => !vergeben.has(b.baumid) && b.stammumfang !== null)
					.map((b) => {
						const d = Math.abs((b.stammumfang as number) - stu);
						const hn = hnListe.includes(hausnummerSchluessel(b.hausnummer));
						return { b, d, hn, wert: d - (hn ? HAUSNUMMER_BONUS : 0) };
					})
					.filter((k) => k.d <= MAX_ABWEICHUNG)
					.sort((x, y) => x.wert - y.wert || x.d - y.d || x.b.baumid - y.b.baumid);

				const best = kandidaten[0];
				if (!best) return { ...basis, qualitaet: "kein_treffer", kandidaten: 0 };
				vergeben.add(best.b.baumid);
				const nah = kandidaten.slice(1).filter((k) => k.d <= EINDEUTIG_BIS);
				let qualitaet: Qualitaet;
				if (best.d <= EINDEUTIG_BIS) {
					qualitaet = best.hn || nah.length === 0 ? "eindeutig" : "mehrdeutig";
				} else {
					qualitaet = "wahrscheinlich";
				}
				return { ...basis, baum: best.b, abweichung_cm: best.d, qualitaet, kandidaten: kandidaten.length, hn: best.hn };
			});
			// Bestätigt die Hausnummer einen Baum der Zeile, ist sein direkter Nachbar mit gleichem Umfang wahrscheinlich gemeint.
			const bestaetigt = baeume.filter((b) => b.hn && b.baum).map((b) => b.baum as KatasterBaum);
			return {
				eintrag,
				baeume: baeume.map(({ hn, ...b }) =>
					!hn &&
					b.qualitaet === "mehrdeutig" &&
					b.baum &&
					bestaetigt.some((x) => meter(x, b.baum as KatasterBaum) <= NACHBAR_M)
						? { ...b, qualitaet: "wahrscheinlich" as const }
						: b,
				),
			};
		});
}

// ---------------------------------------------------------------- Kataster lesen

interface KatasterFeature {
	geometry: { coordinates: number[] | number[][] };
	properties: Partial<KatasterBaum> & { baumid: number };
}

/** Katasterbäume aus einem gesicherten Stand (GeoJSON, MultiPoint oder Point) */
export function katasterBaeume(fc: { features: KatasterFeature[] }): KatasterBaum[] {
	return fc.features.map((f) => {
		const c = f.geometry.coordinates;
		const p = (Array.isArray(c[0]) ? c[0] : c) as number[];
		const q = f.properties;
		return {
			baumid: q.baumid,
			baumnummer: q.baumnummer ?? "",
			strasse: q.strasse ?? "",
			hausnummer: q.hausnummer ?? "",
			gattung_latein: q.gattung_latein ?? "",
			art_deutsch: q.art_deutsch ?? "",
			stammumfang: q.stammumfang || null,
			bezirk: q.bezirk ?? "",
			lng: p[0],
			lat: p[1],
		};
	});
}

export interface ListenDatei {
	/** Stand der Liste, z. B. 2026-09-29 */
	stand: string;
	text: string;
}

/** Ordnet mehrere Listen nacheinander zu; ein Baum wird über alle Listen nur einmal vergeben. */
export function listenZuordnen(
	listen: ListenDatei[],
	baeume: KatasterBaum[],
	manuell: (ManuelleZuordnung & { liste: string })[],
	bezirk = "Hamburg-Mitte",
) {
	const index = indexBauen(baeume, bezirk);
	const vergeben = new Set<number>();
	return listen.map((l) => ({
		stand: l.stand,
		eintraege: eintraegeLesen(l.text),
		zuordnungen: zuordnen(
			eintraegeLesen(l.text),
			index,
			vergeben,
			manuell.filter((m) => m.liste === l.stand),
		),
	}));
}
