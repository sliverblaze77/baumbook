import { useI18nStore } from "../i18n/i18n-store";

interface InfoAbschnitt {
	titel: string;
	/** Absätze; Links als [Text](https://…) */
	absaetze: string[];
}

interface InfoText {
	kopfzeile: string;
	titel: string;
	untertitel: string;
	abschnitte: InfoAbschnitt[];
}

const de: InfoText = {
	kopfzeile: "Finkenwerder zählt · Über das Baumbook",
	titel: "Über das Baumbook",
	untertitel:
		"Ein Gedächtnis für die Straßenbäume in Finkenwerder: was steht, was verschwindet, was nachgepflanzt wird.",
	abschnitte: [
		{
			titel: "Worum es geht",
			absaetze: [
				"Das Straßenbaumkataster der Stadt zeigt immer nur den aktuellen Stand. Fällt ein Baum, verschwindet er still aus den Daten. Das Baumbook hebt jeden Jahresstand auf. So bleibt sichtbar, welche Bäume es gab, welche gefällt wurden und ob Ersatz gepflanzt wurde.",
				"Jeder Straßenbaum bekommt ein eigenes Blatt mit fester Adresse, zum Beispiel baumbook.finkenwerder-zaehlt.de/baum/H287-136-1.",
			],
		},
		{
			titel: "So benutzt Du es",
			absaetze: [
				"Karte: Jeder Punkt ist ein Straßenbaum. Ein Klick schlägt sein Blatt auf.",
				"Filter: Gattung, Art, Stammumfang, Pflanzjahr, Krone und Status lassen sich kombinieren. Der Link in der Adresszeile enthält den Filter und lässt sich teilen.",
				"Nachrichten: Angemeldet kannst Du einem Baum eine Nachricht anpinnen.",
			],
		},
		{
			titel: "Regeln für Nachrichten",
			absaetze: [
				"Jede Nachricht wird vor der Veröffentlichung geprüft, in der Regel innerhalb von 48 Stunden. Bis dahin siehst nur Du sie.",
				"Höchstens 500 Zeichen und 10 Nachrichten am Tag. Keine Werbung, keine Beleidigungen, keine persönlichen Daten anderer.",
				"Jede Nachricht lässt sich melden. Ab zwei Meldungen ist sie bis zur erneuten Prüfung ausgeblendet. Wer wiederholt gegen die Regeln verstößt, wird gesperrt.",
			],
		},
		{
			titel: "Daten",
			absaetze: [
				"Grundlage ist das [Straßenbaumkataster der Freien und Hansestadt Hamburg](https://metaver.de/trefferanzeige?cmd=doShowDocument&docuuid=C1C61928-C602-4E37-AF31-2D23901E2540), Stand 1. Januar 2026, abgerufen über die OGC-Schnittstelle api.hamburg.de. In Finkenwerder sind das 1.609 Bäume.",
				"Das Kataster enthält nur Straßenbäume, keine Bäume in Parks, auf Privatgrund oder an Gewässern. Maße und Pflanzjahre stammen aus der Verwaltung und können Lücken haben.",
			],
		},
		{
			titel: "Technik und Lizenzen",
			absaetze: [
				"Das Baumbook baut auf [Gieß den Kiez](https://github.com/technologiestiftung/giessdenkiez-de) auf, entwickelt von der Technologiestiftung Berlin und dem CityLAB Berlin. Der Code steht unter der MIT-Lizenz, Copyright © Technologiestiftung Berlin.",
				"Kartendaten © [OpenStreetMap](https://www.openstreetmap.org/copyright)-Mitwirkende, Kartendarstellung © Mapbox.",
			],
		},
		{
			titel: "Teil von Finkenwerder zählt",
			absaetze: [
				"Das Baumbook gehört zu [finkenwerder-zaehlt.de](https://finkenwerder-zaehlt.de), das Verkehr und Lärm auf Finkenwerder mit offenen Daten sichtbar macht.",
				"[Impressum](https://finkenwerder-zaehlt.de/impressum.html) · [Datenschutz](https://finkenwerder-zaehlt.de/datenschutz.html)",
			],
		},
	],
};

const en: InfoText = {
	kopfzeile: "Finkenwerder zählt · About the Baumbook",
	titel: "About the Baumbook",
	untertitel:
		"A memory for Finkenwerder's street trees: what stands, what disappears, what gets replanted.",
	abschnitte: [
		{
			titel: "What it is about",
			absaetze: [
				"The city's street tree register only ever shows the current state. When a tree is felled, it silently drops out of the data. The Baumbook keeps every yearly edition, so it stays visible which trees existed, which were felled and whether they were replaced.",
				"Every street tree gets its own sheet with a permanent address, for example baumbook.finkenwerder-zaehlt.de/baum/H287-136-1.",
			],
		},
		{
			titel: "How to use it",
			absaetze: [
				"Map: every dot is a street tree. Click one to open its sheet.",
				"Filter: genus, species, trunk girth, planting year, crown and status can be combined. The link in the address bar contains the filter and can be shared.",
				"Messages: once logged in, you can pin a message to a tree.",
			],
		},
		{
			titel: "Rules for messages",
			absaetze: [
				"Every message is reviewed before it is published, usually within 48 hours. Until then only you can see it.",
				"At most 500 characters and 10 messages a day. No advertising, no insults, no personal data of others.",
				"Every message can be reported. After two reports it is hidden until it has been reviewed again. Accounts that break the rules repeatedly are blocked.",
			],
		},
		{
			titel: "Data",
			absaetze: [
				"The source is the [street tree register of the Free and Hanseatic City of Hamburg](https://metaver.de/trefferanzeige?cmd=doShowDocument&docuuid=C1C61928-C602-4E37-AF31-2D23901E2540), as of 1 January 2026, retrieved via the OGC interface api.hamburg.de. Finkenwerder has 1,609 trees.",
				"The register only covers street trees, not trees in parks, on private land or along waterways. Measurements and planting years come from the administration and may have gaps.",
			],
		},
		{
			titel: "Technology and licences",
			absaetze: [
				"The Baumbook is built on [Gieß den Kiez](https://github.com/technologiestiftung/giessdenkiez-de), developed by Technologiestiftung Berlin and CityLAB Berlin. The code is MIT-licensed, copyright © Technologiestiftung Berlin.",
				"Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, map rendering © Mapbox.",
			],
		},
		{
			titel: "Part of Finkenwerder zählt",
			absaetze: [
				"The Baumbook belongs to [finkenwerder-zaehlt.de](https://finkenwerder-zaehlt.de), which makes traffic and noise on Finkenwerder visible with open data.",
				"[Imprint](https://finkenwerder-zaehlt.de/impressum.html) · [Privacy](https://finkenwerder-zaehlt.de/datenschutz.html)",
			],
		},
	],
};

export function useInfoText(): InfoText {
	const language = useI18nStore((s) => s.language);
	return language === "en" ? en : de;
}
