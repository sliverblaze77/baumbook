import { useI18nStore } from "../i18n/i18n-store";

export interface BaumbookContent {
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
		inPruefung: string;
		formLabel: string;
		platzhalter: string;
		anpinnen: string;
		sendet: string;
		hinweis: string;
		anmelden: string;
		anmeldenHinweis: string;
		zuLang: (max: number) => string;
		gesendet: string;
		fehler: string;
		tageslimit: string;
		loeschen: string;
		ohneName: string;
		gesperrt: string;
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
	moderation: {
		nav: string;
		titel: string;
		untertitel: string;
		keinZugang: string;
		leer: string;
		laden: string;
		meldungen: (n: number) => string;
		inPruefung: string;
		freigeben: string;
		ablehnen: string;
		sperren: string;
		sperrenBestaetigen: string;
		grund: string;
		fehler: string;
		protokollTitel: string;
		protokollLeer: string;
		aktion: Record<string, string>;
		durch: string;
		zumBaum: string;
	};
}

const de: BaumbookContent = {
	blatt: "Blatt",
	schliessen: "Baumblatt schließen",
	laden: "Blatt wird aufgeschlagen …",
	nichtGefunden: "Zu dieser Nummer gibt es kein Blatt im Baumbook.",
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
		inPruefung: "in Prüfung, nur für Dich sichtbar",
		formLabel: "Eine Nachricht an diesen Baum pinnen",
		platzhalter: "Schreib dem Baum ein paar Zeilen …",
		anpinnen: "Anpinnen",
		sendet: "Wird angepinnt …",
		hinweis: "Erscheint nach kurzer Prüfung",
		anmelden: "Anmelden",
		anmeldenHinweis: "Um eine Nachricht zu pinnen, melde Dich an.",
		zuLang: (max) => `Höchstens ${max} Zeichen`,
		gesendet: "Angepinnt. Sobald die Nachricht geprüft ist, sehen sie alle.",
		fehler: "Die Nachricht konnte nicht angepinnt werden.",
		tageslimit:
			"Für heute hast Du genug Nachrichten gepinnt. Morgen geht es weiter.",
		loeschen: "Nachricht löschen",
		ohneName: "Nachbar:in",
		gesperrt: "Dein Konto ist für Nachrichten gesperrt.",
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
		beitraege: "Hat Nachrichten oder Fotos",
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
	moderation: {
		nav: "Prüfen",
		titel: "Nachrichten prüfen",
		untertitel:
			"Neue und gemeldete Nachrichten, älteste zuerst. Ziel: innerhalb von 48 Stunden.",
		keinZugang: "Diese Seite ist nur für die Moderation.",
		leer: "Nichts zu prüfen. Alle Nachrichten sind entschieden.",
		laden: "Warteschlange wird geladen …",
		meldungen: (n) => (n === 1 ? "1 Meldung" : `${n} Meldungen`),
		inPruefung: "neu",
		freigeben: "Freigeben",
		ablehnen: "Ablehnen",
		sperren: "Sperren",
		sperrenBestaetigen: "Ablehnen und Konto sperren",
		grund: "Grund (optional, steht im Protokoll)",
		fehler: "Die Entscheidung konnte nicht gespeichert werden.",
		protokollTitel: "Protokoll",
		protokollLeer: "Noch keine Entscheidungen.",
		aktion: {
			freigeben: "freigegeben",
			ablehnen: "abgelehnt",
			sperren: "abgelehnt und gesperrt",
		},
		durch: "durch",
		zumBaum: "Zum Baumblatt",
	},
};

const en: BaumbookContent = {
	blatt: "Sheet",
	schliessen: "Close tree sheet",
	laden: "Opening the sheet …",
	nichtGefunden: "There is no sheet for this number in the Baumbook.",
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
		inPruefung: "under review, visible only to you",
		formLabel: "Pin a message to this tree",
		platzhalter: "Write the tree a few lines …",
		anpinnen: "Pin it",
		sendet: "Pinning …",
		hinweis: "Appears after a short review",
		anmelden: "Log in",
		anmeldenHinweis: "Log in to pin a message.",
		zuLang: (max) => `At most ${max} characters`,
		gesendet: "Pinned. Everyone will see it once it has been reviewed.",
		fehler: "The message could not be pinned.",
		tageslimit:
			"You have pinned enough messages for today. Try again tomorrow.",
		loeschen: "Delete message",
		ohneName: "Neighbour",
		gesperrt: "Your account is blocked from posting messages.",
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
		beitraege: "Has messages or photos",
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
	moderation: {
		nav: "Review",
		titel: "Review messages",
		untertitel:
			"New and reported messages, oldest first. Target: within 48 hours.",
		keinZugang: "This page is for moderators only.",
		leer: "Nothing to review. All messages are decided.",
		laden: "Loading the queue …",
		meldungen: (n) => (n === 1 ? "1 report" : `${n} reports`),
		inPruefung: "new",
		freigeben: "Approve",
		ablehnen: "Reject",
		sperren: "Block",
		sperrenBestaetigen: "Reject and block account",
		grund: "Reason (optional, goes into the log)",
		fehler: "The decision could not be saved.",
		protokollTitel: "Log",
		protokollLeer: "No decisions yet.",
		aktion: {
			freigeben: "approved",
			ablehnen: "rejected",
			sperren: "rejected and blocked",
		},
		durch: "by",
		zumBaum: "Open tree sheet",
	},
};

export function useBaumbookText(): BaumbookContent {
	const language = useI18nStore((s) => s.language);
	return language === "en" ? en : de;
}
