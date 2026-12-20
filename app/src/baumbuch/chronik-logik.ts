/** M5: Chronik eines Baums aus Pflanzjahr, Jahresständen und Ereignissen, zeitlich sortiert. */
import { BaumSeite } from "./types";

export type ChronikEintrag =
	| { art: "gepflanzt"; jahr: number }
	| { art: "kataster"; datum: string }
	| { art: "entfernt"; datum: string }
	| {
			art: "ersatzFuer";
			datum: string;
			baumnummer: string;
			baumart: string | null;
	  }
	| {
			art: "ersetztDurch";
			datum: string | null;
			baumnummer: string;
			baumart: string | null;
	  }
	| {
			art: "artGeaendert";
			datum: string;
			alt: string | null;
			neu: string | null;
	  };

/** Reihenfolge am selben Tag */
const RANG: Record<ChronikEintrag["art"], number> = {
	gepflanzt: 0,
	kataster: 1,
	ersatzFuer: 2,
	artGeaendert: 3,
	entfernt: 4,
	ersetztDurch: 5,
};

function sortierschluessel(e: ChronikEintrag): string {
	if (e.art === "gepflanzt") {
		return `${e.jahr}-00-00`;
	}
	// Nachfolger ohne bekanntes Datum ans Ende
	return e.datum ?? "9999-99-99";
}

export function chronik(
	baum: Pick<
		BaumSeite,
		| "pflanzjahr"
		| "jahresstaende"
		| "ereignisse"
		| "vorgaenger_baumnummer"
		| "vorgaenger_art"
		| "nachfolger_baumnummer"
		| "nachfolger_art"
	>,
): ChronikEintrag[] {
	const liste: ChronikEintrag[] = [];
	if (baum.pflanzjahr) {
		liste.push({ art: "gepflanzt", jahr: baum.pflanzjahr });
	}
	for (const j of baum.jahresstaende) {
		liste.push({ art: "kataster", datum: j.stichtag });
	}
	let entferntAm: string | null = null;
	for (const e of baum.ereignisse ?? []) {
		if (e.typ === "kataster_entfernt") {
			entferntAm = e.payload.stichtag;
			liste.push({ art: "entfernt", datum: e.payload.stichtag });
		} else if (e.typ === "ersatz_erkannt") {
			liste.push({
				art: "ersatzFuer",
				datum: e.payload.stichtag,
				baumnummer:
					e.payload.vorgaenger_baumnummer ?? baum.vorgaenger_baumnummer ?? "",
				baumart: baum.vorgaenger_art ?? null,
			});
		} else if (e.typ === "art_geaendert") {
			liste.push({
				art: "artGeaendert",
				datum: e.payload.stichtag,
				alt: e.payload.alt.deutsch ?? e.payload.alt.latein,
				neu: e.payload.neu.deutsch ?? e.payload.neu.latein,
			});
		}
	}
	if (baum.nachfolger_baumnummer) {
		liste.push({
			art: "ersetztDurch",
			datum: entferntAm,
			baumnummer: baum.nachfolger_baumnummer,
			baumart: baum.nachfolger_art ?? null,
		});
	}
	return liste
		.map((e, i) => ({ e, i }))
		.sort(
			(a, b) =>
				sortierschluessel(a.e).localeCompare(sortierschluessel(b.e)) ||
				RANG[a.e.art] - RANG[b.e.art] ||
				a.i - b.i,
		)
		.map(({ e }) => e);
}
