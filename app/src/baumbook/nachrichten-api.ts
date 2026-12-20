/** Baumbook: Nachrichtendienst (dienst/nachrichten.py), F13 und F14. */

export const API_URL = import.meta.env.VITE_NACHRICHTEN_URL ?? "/api";

export interface Nachricht {
	id: number;
	baumid: number;
	name: string;
	text: string;
	erstellt: string;
}

export interface ModerationsEintrag extends Nachricht {
	status: "pruefung" | "frei" | "abgelehnt";
	entschieden: string | null;
	grund: string | null;
	meldungen: number;
	meldegruende: string[];
	baumnummer: string | null;
	art_deutsch: string | null;
	strasse: string | null;
}

export type Liste = "pruefung" | "gemeldet" | "frei" | "abgelehnt";

export class ApiFehler extends Error {
	constructor(
		readonly status: number,
		readonly code: string,
	) {
		super(`${status} ${code}`);
	}
}

async function anfrage<T>(pfad: string, daten?: unknown): Promise<T> {
	const r = await fetch(`${API_URL}${pfad}`, {
		method: daten === undefined ? "GET" : "POST",
		headers: daten === undefined ? {} : { "Content-Type": "application/json" },
		body: daten === undefined ? undefined : JSON.stringify(daten),
	});
	const antwort = await r.json().catch(() => ({}));
	if (!r.ok) {
		throw new ApiFehler(r.status, antwort.fehler ?? "unbekannt");
	}
	return antwort as T;
}

export const nachrichtenLaden = (baumid: number | string) =>
	anfrage<Nachricht[]>(`/nachrichten?baum=${encodeURIComponent(baumid)}`);

export const baeumeMitNachrichten = () =>
	anfrage<number[]>("/nachrichten/baeume");

export const anpinnen = (eingabe: {
	baum: number;
	name: string;
	text: string;
	website: string;
}) => anfrage<{ id: number; status: "pruefung" }>("/nachrichten", eingabe);

export const melden = (id: number, grund: string) =>
	anfrage<{ ok: boolean }>(`/nachrichten/${id}/melden`, { grund });

export const moderationLaden = (liste: Liste) =>
	anfrage<ModerationsEintrag[]>(`/moderation?status=${liste}`);

export const entscheiden = (
	id: number,
	aktion: "freigeben" | "ablehnen",
	grund: string,
) => anfrage<{ ok: boolean }>(`/moderation/${id}`, { aktion, grund });
