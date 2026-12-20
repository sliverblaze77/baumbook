/**
 * Baumbook: Zugriff auf die erzeugten Dateien (harvester/src/baumbuch.ts).
 * Kein Server nötig, Caddy liefert sie statisch aus.
 */
import { BaumSeite } from "./types";
import { BilanzZeile, FaelllisteZeile } from "./faellliste/faellliste-logik";

export const DATEN_URL = import.meta.env.VITE_DATEN_URL ?? "/daten";

export interface Stand {
	gebiet: string;
	baeume_im_gebiet: number;
	staende: {
		stichtag: string;
		stadtteil: string | null;
		anzahl: number;
		sha256: string;
		quelle_url: string;
	}[];
	faelllisten: {
		titel: string;
		stand: string;
		bezirk: string;
		sha256: string;
		quelle_url: string;
	}[];
	zuordnung_gegen_stand: string;
	manuelle_zuordnungen: number;
	vergleiche: {
		stichtag: string;
		vergleich: string;
		stadtteil: string | null;
		verschwunden: number;
		neu: number;
		ersatz_erkannt: number;
		art_geaendert: number;
		verschoben: number;
	}[];
	regeln: Record<string, number>;
}

export class NichtGefunden extends Error {}

const zwischenspeicher = new Map<string, Promise<unknown>>();

/** Lädt eine Datei einmal je Sitzung. Fehlgeschlagene Ladeversuche werden vergessen. */
export function datei<T>(pfad: string, signal?: AbortSignal): Promise<T> {
	const vorhanden = zwischenspeicher.get(pfad);
	if (vorhanden) {
		return vorhanden as Promise<T>;
	}
	const laden = fetch(`${DATEN_URL}/${pfad}`, { signal }).then((r) => {
		if (r.status === 404) {
			throw new NichtGefunden(pfad);
		}
		if (!r.ok) {
			throw new Error(`${pfad}: ${r.status}`);
		}
		return r.json() as Promise<T>;
	});
	zwischenspeicher.set(pfad, laden);
	laden.catch(() => zwischenspeicher.delete(pfad));
	return laden;
}

export type Blatt = BaumSeite & { faellliste: FaelllisteZeile[] };

export function blattLaden(baumid: string, signal?: AbortSignal) {
	if (!/^\d+$/.test(baumid)) {
		return Promise.reject(new NichtGefunden(baumid));
	}
	return datei<Blatt>(`baum/${baumid}.json`, signal);
}

export async function baumidZuNummer(baumnummer: string, signal?: AbortSignal) {
	const nummern = await datei<Record<string, number>>(
		"baumnummern.json",
		signal,
	);
	const id = nummern[baumnummer];
	if (id === undefined) {
		throw new NichtGefunden(baumnummer);
	}
	return String(id);
}

export const faelllisteLaden = () =>
	datei<FaelllisteZeile[]>("faellliste.json");
export const bilanzLaden = () => datei<BilanzZeile[]>("bilanz.json");
export const standLaden = () => datei<Stand>("stand.json");
