/**
 * M4 (F4–F6): Typen und reine Funktionen für Fällliste und Bilanz.
 * Daten aus den Sichten faellliste_zeilen, baum_faellliste und faellliste_bilanz.
 */

export type Qualitaet =
	| "eindeutig"
	| "wahrscheinlich"
	| "mehrdeutig"
	| "nur_strasse"
	| "kein_treffer"
	| "manuell";

/** Eine Zeile aus faellliste_zeilen (und baum_faellliste) */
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

/** Eine Zeile aus faellliste_bilanz */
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

/** Zuordnungen, die als „steht auf der Fällliste“ gelten (wie zuordnung_gilt() in der Datenbank) */
export function zuordnungGilt(q: Qualitaet): boolean {
	return q === "eindeutig" || q === "wahrscheinlich" || q === "manuell";
}

/** Die Redaktion kann nur Zeilen für einen einzelnen Baum prüfen. */
export function pruefbar(z: Pick<FaelllisteZeile, "anzahl">): boolean {
	return z.anzahl === 1;
}

/** Ungeklärt: braucht einen Blick der Redaktion */
export function offen(
	z: Pick<FaelllisteZeile, "qualitaet" | "geprueft">,
): boolean {
	return (
		!z.geprueft &&
		(z.qualitaet === "mehrdeutig" ||
			z.qualitaet === "kein_treffer" ||
			z.qualitaet === "nur_strasse")
	);
}

/** Ersatz laut Liste: true (ja), false (nein), null (keine Angabe) */
export function ersatzZugesagt(
	z: Pick<FaelllisteZeile, "ersatz_zugesagt">,
): boolean | null {
	if (z.ersatz_zugesagt === null) {
		return null;
	}
	return z.ersatz_zugesagt > 0;
}

/** Stammumfang wie in der Liste: Einzelwert oder Spanne */
export function stuText(
	z: Pick<FaelllisteZeile, "stu" | "stu_von" | "stu_bis">,
): string {
	if (z.stu !== null) {
		return `${z.stu} cm`;
	}
	if (z.stu_von !== null && z.stu_bis !== null) {
		return `${z.stu_von}–${z.stu_bis} cm`;
	}
	return "–";
}

const ZAHLEN = [
	"faellungen",
	"ersatz_zugesagt",
	"altbaum_steht",
	"gefaellt",
	"ersatz_erkannt",
	"differenz",
] as const;

export type BilanzSumme = Pick<BilanzZeile, (typeof ZAHLEN)[number]>;

export function bilanzSumme(zeilen: BilanzZeile[]): BilanzSumme {
	const s: BilanzSumme = {
		faellungen: 0,
		ersatz_zugesagt: 0,
		altbaum_steht: 0,
		gefaellt: 0,
		ersatz_erkannt: 0,
		differenz: 0,
	};
	for (const z of zeilen) {
		for (const k of ZAHLEN) {
			s[k] += z[k];
		}
	}
	return s;
}

/** Stadtteile, alphabetisch */
export function stadtteile(zeilen: { stadtteil: string }[]): string[] {
	return [...new Set(zeilen.map((z) => z.stadtteil))].sort((a, b) =>
		a.localeCompare(b, "de"),
	);
}

function csvFeld(wert: string | number): string {
	const s = String(wert);
	return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * F6: Bilanz als CSV (Semikolon, UTF-8 mit BOM, damit Excel Umlaute erkennt).
 * Die Kopfzeile kommt aus den UI-Texten.
 */
export function bilanzCsv(
	zeilen: BilanzZeile[],
	kopf: Record<keyof BilanzZeile, string>,
): string {
	const spalten: (keyof BilanzZeile)[] = [
		"bezirk",
		"stadtteil",
		"strasse",
		"faellungen",
		"ersatz_zugesagt",
		"altbaum_steht",
		"gefaellt",
		"ersatz_erkannt",
		"differenz",
		"listen",
	];
	const zeilenText = [
		spalten.map((s) => csvFeld(kopf[s])).join(";"),
		...zeilen.map((z) => spalten.map((s) => csvFeld(z[s])).join(";")),
	];
	return `\uFEFF${zeilenText.join("\r\n")}\r\n`;
}
