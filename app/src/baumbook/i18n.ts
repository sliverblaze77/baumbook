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
	},
};

export function useBaumbookText(): BaumbookContent {
	const language = useI18nStore((s) => s.language);
	return language === "en" ? en : de;
}
