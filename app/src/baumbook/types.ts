export interface Jahresstand {
	stichtag: string;
	stammumfang: number | null;
	kronendurchmesser: number | null;
	pflanzjahr: number | null;
}

export interface BaumSeite {
	id: string;
	baumid: number | null;
	baumnummer: string | null;
	art_deutsch: string | null;
	art_latein: string | null;
	gattung_deutsch: string | null;
	gattung_latein: string | null;
	pflanzjahr: number | null;
	stammumfang: number | null;
	kronendurchmesser: number | null;
	status: "aktiv" | "verschwunden" | "gemeldet_gefaellt" | "unbestaetigt";
	strasse: string | null;
	hausnummer: string | null;
	standort_key: string | null;
	lat: number;
	lng: number;
	jahresstaende: Jahresstand[];
}

export interface Nachricht {
	id: number;
	tree_id: string;
	text: string;
	mod_status: "pruefung" | "frei" | "abgelehnt";
	created_at: string;
	ist_eigene: boolean;
	anzeigename: string | null;
}
