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
	/** M5: Vorgänger und Nachfolger am Standort, Ereignisse aus dem Vergleich der Jahresstände */
	vorgaenger_baumnummer?: string | null;
	vorgaenger_art?: string | null;
	nachfolger_baumnummer?: string | null;
	nachfolger_art?: string | null;
	ereignisse?: Ereignis[];
}

export type Ereignis =
	| { typ: "kataster_entfernt"; payload: { stichtag: string } }
	| {
			typ: "ersatz_erkannt";
			payload: { stichtag: string; vorgaenger_baumnummer: string | null };
	  }
	| {
			typ: "art_geaendert";
			payload: {
				stichtag: string;
				alt: { deutsch: string | null; latein: string | null };
				neu: { deutsch: string | null; latein: string | null };
			};
	  };

export interface Nachricht {
	id: number;
	tree_id: string;
	text: string;
	mod_status: "pruefung" | "frei" | "abgelehnt";
	created_at: string;
	ist_eigene: boolean;
	anzeigename: string | null;
}
