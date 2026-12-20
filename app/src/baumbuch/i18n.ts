import { useI18nStore } from "../i18n/i18n-store";

export interface BaumbuchContent {
	blatt: string;
	schliessen: string;
	laden: string;
	nichtGefunden: string;
	masseTitel: string;
	stichtag: string;
	stammumfang: string;
	krone: string;
	pflanzjahr: string;
	unbekannt: string;
	chronikTitel: string;
	gepflanzt: (strasse: string) => string;
	imKataster: string;
	chronik: {
		entfernt: string;
		ersatzFuer: string;
		ersetztDurch: string;
		artGeaendert: (alt: string, neu: string) => string;
		baum: (nr: string) => string;
		spaeter: string;
	};
	status: Record<string, string>;
	teilen: string;
	kopiert: string;
	nachrichten: {
		titel: string;
		untertitel: string;
		keine: string;
		formLabel: string;
		nameLabel: string;
		namePlatzhalter: string;
		textLabel: string;
		platzhalter: string;
		honigtopf: string;
		anpinnen: string;
		sendet: string;
		hinweis: string;
		zuLang: (max: number) => string;
		gesendet: string;
		fehler: string;
		limit: string;
		melden: string;
		gemeldet: string;
	};
	filter: {
		titel: string;
		ergebnis: (treffer: string, gesamt: string) => string;
		artTitel: string;
		suche: string;
		keineTreffer: string;
		gattung: string;
		art: string;
		stammumfangTitel: string;
		pflanzjahrTitel: string;
		kroneTitel: string;
		statusTitel: string;
		status: Record<string, string>;
		besondereTitel: string;
		faellliste: string;
		faelllisteHinweis: string;
		beitraege: string;
		undMehr: string;
		alle: string;
		zuruecksetzen: string;
		zeigen: string;
		schliessen: string;
		von: string;
		bis: string;
	};
	faellliste: {
		nav: string;
		hinweisTitel: string;
		hinweisTitelGefaellt: string;
		liste: string;
		grund: string;
		ersatz: string;
		ersatzJa: string;
		ersatzNein: string;
		ersatzUnbekannt: string;
		zuordnung: string;
		qualitaet: Record<string, string>;
		qualitaetErklaerung: Record<string, string>;
		titel: string;
		untertitel: string;
		quelle: string;
		tabEintraege: string;
		tabBilanz: string;
		stadtteil: string;
		alleStadtteile: string;
		nurOffene: string;
		laden: string;
		leer: string;
		strasse: string;
		baumart: string;
		stu: string;
		baum: string;
		moeglicherBaum: string;
		baeume: (n: number) => string;
		kandidaten: (n: number) => string;
		abweichung: (cm: number) => string;
		bilanzErklaerung: string;
		spalten: {
			bezirk: string;
			stadtteil: string;
			strasse: string;
			faellungen: string;
			ersatzZugesagt: string;
			altbaumSteht: string;
			gefaellt: string;
			ersatzErkannt: string;
			differenz: string;
			listen: string;
		};
		summe: string;
		csv: string;
		pruefen: string;
		bestaetigen: string;
		zuordnen: string;
		keinBaum: string;
		baumnummer: string;
		notiz: string;
		pruefFehler: string;
		geprueft: string;
	};
	methodik: {
		nav: string;
	};
	legende: {
		titel: string;
		baum: string;
		faellliste: string;
		ersatz: string;
		weg: string;
		filter: string;
		treffer: string;
	};
	moderation: {
		nav: string;
		titel: string;
		untertitel: string;
		keinZugang: string;
		leer: string;
		laden: string;
		listen: Record<"pruefung" | "gemeldet" | "frei" | "abgelehnt", string>;
		meldungen: (n: number) => string;
		entschieden: (datum: string) => string;
		freigeben: string;
		ablehnen: string;
		behalten: string;
		zurueckziehen: string;
		grund: string;
		grundAnzeige: string;
		fehler: string;
		zumBaum: string;
	};
}

const de: BaumbuchContent = {
	blatt: "Blatt",
	schliessen: "Baumblatt schließen",
	laden: "Blatt wird aufgeschlagen …",
	nichtGefunden: "Zu dieser Nummer gibt es kein Blatt im Baumbuch.",
	masseTitel: "Maße je Jahresstand",
	stichtag: "Stichtag",
	stammumfang: "Stammumfang",
	krone: "Krone",
	pflanzjahr: "Pflanzjahr",
	unbekannt: "unbekannt",
	chronikTitel: "Chronik",
	gepflanzt: (strasse) => (strasse ? `gepflanzt am ${strasse}` : "gepflanzt"),
	imKataster: "steht im Straßenbaumkataster",
	chronik: {
		entfernt: "nicht mehr im Kataster, vermutlich gefällt",
		ersatzFuer: "Ersatz für",
		ersetztDurch: "Ersatz erkannt:",
		artGeaendert: (alt, neu) =>
			`Art im Kataster geändert: von ${alt} zu ${neu}`,
		baum: (nr) => `Baum ${nr}`,
		spaeter: "später",
	},
	status: {
		aktiv: "",
		verschwunden: "Nicht mehr im Kataster",
		gemeldet_gefaellt: "Als gefällt gemeldet",
		unbestaetigt: "Unbestätigt",
	},
	teilen: "Link zu diesem Blatt kopieren",
	kopiert: "Link kopiert",
	nachrichten: {
		titel: "Angepinnte Nachrichten",
		untertitel: "Was Nachbar:innen diesem Baum hinterlassen haben.",
		keine: "Noch hat niemand diesem Baum etwas hinterlassen.",
		formLabel: "Eine Nachricht an diesen Baum pinnen",
		nameLabel: "Dein Name (erscheint unter der Nachricht)",
		namePlatzhalter: "z. B. Anna aus dem Steendiek",
		textLabel: "Nachricht",
		platzhalter: "Schreib dem Baum ein paar Zeilen …",
		honigtopf: "Bitte leer lassen",
		anpinnen: "Anpinnen",
		sendet: "Wird angepinnt …",
		hinweis: "Erscheint nach kurzer Prüfung",
		zuLang: (max) => `Höchstens ${max} Zeichen`,
		gesendet: "Angepinnt. Sobald die Nachricht geprüft ist, sehen sie alle.",
		fehler: "Die Nachricht konnte nicht angepinnt werden.",
		limit:
			"Gerade kommen sehr viele Nachrichten an. Versuch es in einer Stunde noch einmal.",
		melden: "Melden",
		gemeldet: "Gemeldet. Danke, wir sehen es uns an.",
	},
	filter: {
		titel: "Bäume filtern",
		ergebnis: (treffer, gesamt) => `${treffer} von ${gesamt} Bäumen`,
		artTitel: "Gattung und Art",
		suche: "Gattung oder Art suchen",
		keineTreffer: "Keine passende Gattung oder Art",
		gattung: "Gattung",
		art: "Art",
		stammumfangTitel: "Stammumfang",
		pflanzjahrTitel: "Pflanzjahr",
		kroneTitel: "Kronendurchmesser",
		statusTitel: "Status",
		besondereTitel: "Besondere Bäume",
		faellliste: "Steht auf einer Fällliste",
		faelllisteHinweis: "Zurzeit steht keiner dieser Bäume auf einer Fällliste.",
		beitraege: "Hat Nachrichten",
		status: {
			aktiv: "steht",
			verschwunden: "nicht mehr im Kataster",
			gemeldet_gefaellt: "als gefällt gemeldet",
			unbestaetigt: "unbestätigt",
		},
		undMehr: "und mehr",
		alle: "alle",
		zuruecksetzen: "Zurücksetzen",
		zeigen: "Karte zeigen",
		schliessen: "Filter schließen",
		von: "von",
		bis: "bis",
	},
	faellliste: {
		nav: "Fällliste",
		hinweisTitel: "Steht auf einer Fällliste",
		hinweisTitelGefaellt: "Stand auf einer Fällliste",
		liste: "Liste",
		grund: "Fällgrund",
		ersatz: "Ersatzpflanzung",
		ersatzJa: "zugesagt",
		ersatzNein: "nicht zugesagt",
		ersatzUnbekannt: "keine Angabe",
		zuordnung: "Zuordnung",
		qualitaet: {
			eindeutig: "eindeutig",
			wahrscheinlich: "wahrscheinlich",
			mehrdeutig: "mehrdeutig",
			nur_strasse: "nur Straße",
			kein_treffer: "kein Treffer",
			manuell: "geprüft",
		},
		qualitaetErklaerung: {
			eindeutig: "Straße, Art und Stammumfang passen zu genau diesem Baum.",
			wahrscheinlich:
				"Passt am besten, aber mit größerer Abweichung im Stammumfang.",
			mehrdeutig: "Mehrere Bäume passen gleich gut.",
			nur_strasse: "Die Liste nennt nur eine Spanne für mehrere Bäume.",
			kein_treffer: "Kein passender Baum im Kataster.",
			manuell: "Von der Redaktion geprüft.",
		},
		titel: "Fällliste",
		untertitel:
			"Angekündigte Fällungen von Straßenbäumen im Bezirk Hamburg-Mitte und ihre Zuordnung zum Kataster.",
		quelle: "Quelle: Fälllisten des Bezirksamts Hamburg-Mitte",
		tabEintraege: "Einträge",
		tabBilanz: "Bilanz",
		stadtteil: "Stadtteil",
		alleStadtteile: "alle Stadtteile",
		nurOffene: "nur ungeklärte Zuordnungen",
		laden: "Liste wird geladen …",
		leer: "Keine Einträge.",
		strasse: "Straße",
		baumart: "Baumart",
		stu: "Stammumfang",
		baum: "Baum",
		moeglicherBaum: "möglicher Baum",
		baeume: (n) => (n === 1 ? "1 Baum" : `${n} Bäume`),
		kandidaten: (n) => (n === 1 ? "1 Kandidat" : `${n} Kandidaten`),
		abweichung: (cm) => `${cm} cm Abweichung`,
		bilanzErklaerung:
			"Gefällt und Ersatz erkannt füllen sich mit dem nächsten Jahresstand des Katasters (Anfang 2027).",
		spalten: {
			bezirk: "Bezirk",
			stadtteil: "Stadtteil",
			strasse: "Straße",
			faellungen: "Fällungen",
			ersatzZugesagt: "Ersatz zugesagt",
			altbaumSteht: "Altbaum steht",
			gefaellt: "Gefällt",
			ersatzErkannt: "Ersatz erkannt",
			differenz: "Differenz",
			listen: "Listen",
		},
		summe: "Summe",
		csv: "Als CSV herunterladen",
		pruefen: "Prüfen",
		bestaetigen: "Bestätigen",
		zuordnen: "Zuordnen",
		keinBaum: "Kein Baum",
		baumnummer: "Baumnummer",
		notiz: "Notiz (optional)",
		pruefFehler: "Konnte nicht gespeichert werden. Stimmt die Baumnummer?",
		geprueft: "geprüft",
	},
	methodik: {
		nav: "Methode",
	},
	legende: {
		titel: "Legende",
		baum: "Straßenbaum",
		faellliste: "Steht auf einer Fällliste",
		ersatz: "Ersatzpflanzung erkannt",
		weg: "Nicht mehr im Kataster",
		filter: "Passt nicht zum Filter",
		treffer: "Treffer des Filters",
	},
	moderation: {
		nav: "Prüfen",
		titel: "Nachrichten prüfen",
		untertitel:
			"Neue Nachrichten zuerst prüfen, älteste oben. Ziel: innerhalb von 48 Stunden.",
		keinZugang:
			"Diese Seite ist nur für die Moderation. Bitte mit dem Moderationspasswort anmelden.",
		leer: "Hier ist gerade nichts.",
		laden: "Wird geladen …",
		listen: {
			pruefung: "Neu",
			gemeldet: "Gemeldet",
			frei: "Freigegeben",
			abgelehnt: "Abgelehnt",
		},
		meldungen: (n) => (n === 1 ? "1 Meldung" : `${n} Meldungen`),
		entschieden: (datum) => `entschieden am ${datum}`,
		freigeben: "Freigeben",
		ablehnen: "Ablehnen",
		behalten: "Behalten",
		zurueckziehen: "Zurückziehen",
		grund: "Grund (optional, nur für die Moderation)",
		grundAnzeige: "Grund",
		fehler: "Die Entscheidung konnte nicht gespeichert werden.",
		zumBaum: "Zum Baumblatt",
	},
};

const en: BaumbuchContent = {
	blatt: "Sheet",
	schliessen: "Close tree sheet",
	laden: "Opening the sheet …",
	nichtGefunden: "There is no sheet for this number in the Baumbuch.",
	masseTitel: "Measurements by register year",
	stichtag: "Reference date",
	stammumfang: "Trunk girth",
	krone: "Crown",
	pflanzjahr: "Planted",
	unbekannt: "unknown",
	chronikTitel: "Chronicle",
	gepflanzt: (strasse) => (strasse ? `planted on ${strasse}` : "planted"),
	imKataster: "listed in the street tree register",
	chronik: {
		entfernt: "no longer in the register, probably felled",
		ersatzFuer: "Replaces",
		ersetztDurch: "Replacement found:",
		artGeaendert: (alt, neu) =>
			`Species changed in the register: from ${alt} to ${neu}`,
		baum: (nr) => `tree ${nr}`,
		spaeter: "later",
	},
	status: {
		aktiv: "",
		verschwunden: "No longer in the register",
		gemeldet_gefaellt: "Reported as felled",
		unbestaetigt: "Unconfirmed",
	},
	teilen: "Copy link to this sheet",
	kopiert: "Link copied",
	nachrichten: {
		titel: "Pinned messages",
		untertitel: "What neighbours have left for this tree.",
		keine: "Nobody has left anything for this tree yet.",
		formLabel: "Pin a message to this tree",
		nameLabel: "Your name (shown below the message)",
		namePlatzhalter: "e.g. Anna from Steendiek",
		textLabel: "Message",
		platzhalter: "Write the tree a few lines …",
		honigtopf: "Please leave empty",
		anpinnen: "Pin it",
		sendet: "Pinning …",
		hinweis: "Appears after a short review",
		zuLang: (max) => `At most ${max} characters`,
		gesendet: "Pinned. Everyone will see it once it has been reviewed.",
		fehler: "The message could not be pinned.",
		limit:
			"Lots of messages are arriving right now. Please try again in an hour.",
		melden: "Report",
		gemeldet: "Reported. Thanks, we will take a look.",
	},
	filter: {
		titel: "Filter trees",
		ergebnis: (treffer, gesamt) => `${treffer} of ${gesamt} trees`,
		artTitel: "Genus and species",
		suche: "Search genus or species",
		keineTreffer: "No matching genus or species",
		gattung: "Genus",
		art: "Species",
		stammumfangTitel: "Trunk girth",
		pflanzjahrTitel: "Year planted",
		kroneTitel: "Crown diameter",
		statusTitel: "Status",
		besondereTitel: "Notable trees",
		faellliste: "On a felling list",
		faelllisteHinweis: "None of these trees is on a felling list right now.",
		beitraege: "Has messages",
		status: {
			aktiv: "standing",
			verschwunden: "no longer in the register",
			gemeldet_gefaellt: "reported as felled",
			unbestaetigt: "unconfirmed",
		},
		undMehr: "or more",
		alle: "all",
		zuruecksetzen: "Reset",
		zeigen: "Show map",
		schliessen: "Close filter",
		von: "from",
		bis: "to",
	},
	faellliste: {
		nav: "Felling list",
		hinweisTitel: "On a felling list",
		hinweisTitelGefaellt: "Was on a felling list",
		liste: "List",
		grund: "Reason",
		ersatz: "Replacement",
		ersatzJa: "promised",
		ersatzNein: "not promised",
		ersatzUnbekannt: "not stated",
		zuordnung: "Match",
		qualitaet: {
			eindeutig: "certain",
			wahrscheinlich: "likely",
			mehrdeutig: "ambiguous",
			nur_strasse: "street only",
			kein_treffer: "no match",
			manuell: "reviewed",
		},
		qualitaetErklaerung: {
			eindeutig: "Street, species and girth match exactly this tree.",
			wahrscheinlich: "Best match, but with a larger difference in girth.",
			mehrdeutig: "Several trees match equally well.",
			nur_strasse: "The list only gives a range for several trees.",
			kein_treffer: "No matching tree in the register.",
			manuell: "Reviewed by the editors.",
		},
		titel: "Felling list",
		untertitel:
			"Announced fellings of street trees in the Hamburg-Mitte district and how they match the register.",
		quelle: "Source: felling lists of the Hamburg-Mitte district office",
		tabEintraege: "Entries",
		tabBilanz: "Balance",
		stadtteil: "Quarter",
		alleStadtteile: "all quarters",
		nurOffene: "only unresolved matches",
		laden: "Loading the list …",
		leer: "No entries.",
		strasse: "Street",
		baumart: "Species",
		stu: "Girth",
		baum: "Tree",
		moeglicherBaum: "possible tree",
		baeume: (n) => (n === 1 ? "1 tree" : `${n} trees`),
		kandidaten: (n) => (n === 1 ? "1 candidate" : `${n} candidates`),
		abweichung: (cm) => `${cm} cm off`,
		bilanzErklaerung:
			"Felled and replacement found fill in with the next register update (early 2027).",
		spalten: {
			bezirk: "District",
			stadtteil: "Quarter",
			strasse: "Street",
			faellungen: "Fellings",
			ersatzZugesagt: "Replacement promised",
			altbaumSteht: "Old tree standing",
			gefaellt: "Felled",
			ersatzErkannt: "Replacement found",
			differenz: "Difference",
			listen: "Lists",
		},
		summe: "Total",
		csv: "Download as CSV",
		pruefen: "Review",
		bestaetigen: "Confirm",
		zuordnen: "Assign",
		keinBaum: "No tree",
		baumnummer: "Tree number",
		notiz: "Note (optional)",
		pruefFehler: "Could not be saved. Is the tree number correct?",
		geprueft: "reviewed",
	},
	methodik: {
		nav: "Method",
	},
	legende: {
		titel: "Legend",
		baum: "Street tree",
		faellliste: "On a felling list",
		ersatz: "Replacement detected",
		weg: "No longer in the register",
		filter: "Does not match the filter",
		treffer: "Matches the filter",
	},
	moderation: {
		nav: "Review",
		titel: "Review messages",
		untertitel:
			"Review new messages first, oldest on top. Target: within 48 hours.",
		keinZugang:
			"This page is for moderators only. Please sign in with the moderation password.",
		leer: "Nothing here right now.",
		laden: "Loading …",
		listen: {
			pruefung: "New",
			gemeldet: "Reported",
			frei: "Approved",
			abgelehnt: "Rejected",
		},
		meldungen: (n) => (n === 1 ? "1 report" : `${n} reports`),
		entschieden: (datum) => `decided on ${datum}`,
		freigeben: "Approve",
		ablehnen: "Reject",
		behalten: "Keep",
		zurueckziehen: "Withdraw",
		grund: "Reason (optional, for moderators only)",
		grundAnzeige: "Reason",
		fehler: "The decision could not be saved.",
		zumBaum: "Open tree sheet",
	},
};

export function useBaumbuchText(): BaumbuchContent {
	const language = useI18nStore((s) => s.language);
	return language === "en" ? en : de;
}
