/**
 * F2: Filter nach Gattung, Art, Stammumfang, Pflanzjahr, Krone und Status.
 * Reine Funktionen, damit Karte, Ergebnisanzahl und URL-Hash dieselbe Regel nutzen.
 */
import type { Expression } from "mapbox-gl";

export interface Bereich {
	min: number;
	max: number;
}

export interface BaumFilter {
	gattungen: string[];
	arten: string[];
	stammumfang: Bereich;
	pflanzjahr: Bereich;
	krone: Bereich;
	status: string[];
	/** nur Bäume auf einer Fällliste */
	faellliste: boolean;
	/** nur Bäume mit freigegebenen Nachrichten (Fotos folgen später) */
	beitraege: boolean;
}

/** Daten, die nicht in trees.geojson stehen, sondern live aus der Datenbank kommen. */
export interface FilterKontext {
	/** Baum-IDs (baumid als Text) mit freigegebenen Nachrichten */
	mitBeitraegen: ReadonlySet<string>;
	/** Baum-IDs mit gültiger Zuordnung zu einer Fällliste (F4) */
	aufFaellliste: ReadonlySet<string>;
}

export const LEERER_KONTEXT: FilterKontext = {
	mitBeitraegen: new Set(),
	aufFaellliste: new Set(),
};

/** Eigenschaften eines Baums in trees.geojson */
export interface BaumMerkmale {
	id?: string;
	gattung?: string;
	art?: string;
	stammumfang?: number | null;
	pflanzjahr?: number | null;
	krone?: number | null;
	status?: string;
	/** Lage aus der Geometrie, für das Heranzoomen an die Treffer */
	lng?: number;
	lat?: number;
}

/** Grenzen der Schieberegler. Am oberen Ende von Stammumfang und Krone heißt der Wert „und mehr“. */
export const GRENZEN = {
	stammumfang: { min: 0, max: 400, schritt: 10 },
	pflanzjahr: { min: 1890, max: 2026, schritt: 1 },
	krone: { min: 0, max: 25, schritt: 1 },
} as const;

type BereichsFeld = keyof typeof GRENZEN;
const BEREICHE: BereichsFeld[] = ["stammumfang", "pflanzjahr", "krone"];
const OFFEN_NACH_OBEN: Record<BereichsFeld, boolean> = {
	stammumfang: true,
	pflanzjahr: false,
	krone: true,
};

export function leererFilter(): BaumFilter {
	return {
		gattungen: [],
		arten: [],
		stammumfang: { min: GRENZEN.stammumfang.min, max: GRENZEN.stammumfang.max },
		pflanzjahr: { min: GRENZEN.pflanzjahr.min, max: GRENZEN.pflanzjahr.max },
		krone: { min: GRENZEN.krone.min, max: GRENZEN.krone.max },
		status: [],
		faellliste: false,
		beitraege: false,
	};
}

export function bereichAktiv(f: BaumFilter, feld: BereichsFeld): boolean {
	return f[feld].min !== GRENZEN[feld].min || f[feld].max !== GRENZEN[feld].max;
}

/** Zahl der aktiven Filtergruppen (Art/Gattung zählt als eine). */
export function anzahlAktiv(f: BaumFilter): number {
	let n = 0;
	if (f.gattungen.length || f.arten.length) {
		n++;
	}
	for (const feld of BEREICHE) {
		if (bereichAktiv(f, feld)) {
			n++;
		}
	}
	if (f.status.length) {
		n++;
	}
	if (f.faellliste) {
		n++;
	}
	if (f.beitraege) {
		n++;
	}
	return n;
}

function imBereich(
	wert: number | null | undefined,
	f: BaumFilter,
	feld: BereichsFeld,
): boolean {
	if (!bereichAktiv(f, feld)) {
		return true;
	}
	if (wert === null || wert === undefined) {
		return false;
	}
	const { min, max } = f[feld];
	const oben =
		OFFEN_NACH_OBEN[feld] && max === GRENZEN[feld].max ? Infinity : max;
	return wert >= min && wert <= oben;
}

export function passt(
	b: BaumMerkmale,
	f: BaumFilter,
	k: FilterKontext = LEERER_KONTEXT,
): boolean {
	if (f.faellliste && !k.aufFaellliste.has(b.id ?? "")) {
		return false;
	}
	if (f.beitraege && !k.mitBeitraegen.has(b.id ?? "")) {
		return false;
	}
	if (f.gattungen.length || f.arten.length) {
		const treffer =
			f.gattungen.includes(b.gattung ?? "") || f.arten.includes(b.art ?? "");
		if (!treffer) {
			return false;
		}
	}
	if (f.status.length && !f.status.includes(b.status ?? "")) {
		return false;
	}
	return (
		imBereich(b.stammumfang, f, "stammumfang") &&
		imBereich(b.pflanzjahr, f, "pflanzjahr") &&
		imBereich(b.krone, f, "krone")
	);
}

/** Mapbox-Filterausdruck mit derselben Regel wie `passt`; null heißt: alles zeigen. */
export function kartenAusdruck(
	f: BaumFilter,
	k: FilterKontext = LEERER_KONTEXT,
): Expression | null {
	const teile: Expression[] = [];
	if (f.faellliste) {
		teile.push(["in", ["get", "id"], ["literal", [...k.aufFaellliste]]]);
	}
	if (f.beitraege) {
		teile.push(["in", ["get", "id"], ["literal", [...k.mitBeitraegen]]]);
	}
	if (f.gattungen.length || f.arten.length) {
		teile.push([
			"any",
			["in", ["get", "gattung"], ["literal", f.gattungen]],
			["in", ["get", "art"], ["literal", f.arten]],
		]);
	}
	if (f.status.length) {
		teile.push(["in", ["get", "status"], ["literal", f.status]]);
	}
	for (const feld of BEREICHE) {
		if (!bereichAktiv(f, feld)) {
			continue;
		}
		const { min, max } = f[feld];
		const wert: Expression = ["get", feld];
		const bedingung: Expression[] = [
			["!=", wert, null],
			[">=", ["to-number", wert], min],
		];
		if (!(OFFEN_NACH_OBEN[feld] && max === GRENZEN[feld].max)) {
			bedingung.push(["<=", ["to-number", wert], max]);
		}
		teile.push(["all", ...bedingung]);
	}
	if (!teile.length) {
		return null;
	}
	return ["all", ...teile];
}

const KURZ: Record<BereichsFeld, string> = {
	stammumfang: "stu",
	pflanzjahr: "jahr",
	krone: "krone",
};

/** Filter als URL-Hash, z. B. `#gattung=Linde,Ahorn&stu=100-400`. Leerer Filter ergibt "". */
export function filterZuHash(f: BaumFilter): string {
	const p = new URLSearchParams();
	if (f.gattungen.length) {
		p.set("gattung", f.gattungen.join(","));
	}
	if (f.arten.length) {
		p.set("art", f.arten.join(","));
	}
	for (const feld of BEREICHE) {
		if (bereichAktiv(f, feld)) {
			p.set(KURZ[feld], `${f[feld].min}-${f[feld].max}`);
		}
	}
	if (f.status.length) {
		p.set("status", f.status.join(","));
	}
	if (f.faellliste) {
		p.set("faellliste", "1");
	}
	if (f.beitraege) {
		p.set("beitraege", "1");
	}
	const s = p.toString();
	return s ? `#${s}` : "";
}

function liste(wert: string | null): string[] {
	return wert
		? wert
				.split(",")
				.map((s) => s.trim())
				.filter(Boolean)
		: [];
}

function bereich(wert: string | null, feld: BereichsFeld): Bereich {
	const g = GRENZEN[feld];
	const m = wert?.match(/^(\d+)-(\d+)$/);
	if (!m) {
		return { min: g.min, max: g.max };
	}
	const min = Math.max(g.min, Math.min(Number(m[1]), g.max));
	const max = Math.min(g.max, Math.max(Number(m[2]), min));
	return { min, max };
}

export function hashZuFilter(hash: string): BaumFilter {
	const p = new URLSearchParams(hash.replace(/^#/, ""));
	return {
		gattungen: liste(p.get("gattung")),
		arten: liste(p.get("art")),
		stammumfang: bereich(p.get(KURZ.stammumfang), "stammumfang"),
		pflanzjahr: bereich(p.get(KURZ.pflanzjahr), "pflanzjahr"),
		krone: bereich(p.get(KURZ.krone), "krone"),
		status: liste(p.get("status")),
		faellliste: p.get("faellliste") === "1",
		beitraege: p.get("beitraege") === "1",
	};
}

export interface Auswahl {
	wert: string;
	anzahl: number;
}

/** Häufigkeit je Wert, häufigste zuerst; leere Werte fallen weg. */
export function zaehlen(
	baeume: BaumMerkmale[],
	feld: "gattung" | "art" | "status",
): Auswahl[] {
	const n = new Map<string, number>();
	for (const b of baeume) {
		const w = b[feld];
		if (w) {
			n.set(w, (n.get(w) ?? 0) + 1);
		}
	}
	return [...n]
		.map(([wert, anzahl]) => ({ wert, anzahl }))
		.sort((a, b) => b.anzahl - a.anzahl || a.wert.localeCompare(b.wert, "de"));
}

export function anzahlTreffer(
	baeume: BaumMerkmale[],
	f: BaumFilter,
	k: FilterKontext = LEERER_KONTEXT,
): number {
	let n = 0;
	for (const b of baeume) {
		if (passt(b, f, k)) {
			n++;
		}
	}
	return n;
}

export type Rahmen = [[number, number], [number, number]];

/** Rahmen um alle Treffer mit Lage, null ohne Treffer. */
export function trefferRahmen(
	baeume: BaumMerkmale[],
	f: BaumFilter,
	k: FilterKontext = LEERER_KONTEXT,
): { rahmen: Rahmen; anzahl: number } | null {
	let anzahl = 0;
	let w = Infinity;
	let s = Infinity;
	let o = -Infinity;
	let n = -Infinity;
	for (const b of baeume) {
		if (b.lng === undefined || b.lat === undefined || !passt(b, f, k)) {
			continue;
		}
		anzahl++;
		w = Math.min(w, b.lng);
		o = Math.max(o, b.lng);
		s = Math.min(s, b.lat);
		n = Math.max(n, b.lat);
	}
	return anzahl ? { rahmen: [[w, s], [o, n]], anzahl } : null;
}
