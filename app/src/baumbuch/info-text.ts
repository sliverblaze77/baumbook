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
	kopfzeile: "Finkenwerder zählt · Über das Baumbuch",
	titel: "Über das Baumbuch",
	untertitel:
		"Ein Gedächtnis für die Straßenbäume in Finkenwerder: was steht, was verschwindet, was nachgepflanzt wird.",
	abschnitte: [
		{
			titel: "Worum es geht",
			absaetze: [
				"Das Straßenbaumkataster der Stadt zeigt immer nur den aktuellen Stand. Fällt ein Baum, verschwindet er still aus den Daten. Das Baumbuch hebt jeden Jahresstand auf. So bleibt sichtbar, welche Bäume es gab, welche gefällt wurden und ob Ersatz gepflanzt wurde.",
				"Jeder Straßenbaum bekommt ein eigenes Blatt mit fester Adresse, zum Beispiel baumbuch.finkenwerder-zaehlt.de/baum/H287-136-1.",
			],
		},
		{
			titel: "So benutzt Du es",
			absaetze: [
				"Karte: Jeder Punkt ist ein Straßenbaum. Ein Klick schlägt sein Blatt auf.",
				"Filter: Gattung, Art, Stammumfang, Pflanzjahr, Krone und Status lassen sich kombinieren. Der Link in der Adresszeile enthält den Filter und lässt sich teilen.",
				"Nachrichten: Du kannst jedem Baum eine Nachricht anpinnen. Ein Konto brauchst Du nicht, nur einen Namen.",
			],
		},
		{
			titel: "Regeln für Nachrichten",
			absaetze: [
				"Jede Nachricht wird vor der Veröffentlichung geprüft, in der Regel innerhalb von 48 Stunden.",
				"Höchstens 500 Zeichen. Keine Werbung, keine Beleidigungen, keine persönlichen Daten anderer.",
				"Jede Nachricht lässt sich melden. Die Moderation prüft sie dann erneut.",
				"Gespeichert werden Name, Text und Zeitpunkt. IP-Adressen speichern wir nicht.",
			],
		},
		{
			titel: "Daten",
			absaetze: [
				"Grundlage ist das [Straßenbaumkataster der Freien und Hansestadt Hamburg](https://metaver.de/trefferanzeige?cmd=doShowDocument&docuuid=C1C61928-C602-4E37-AF31-2D23901E2540), Stand 1. Januar 2026, abgerufen über die OGC-Schnittstelle api.hamburg.de. In Finkenwerder sind das 1.609 Bäume.",
				"Das Kataster enthält nur Straßenbäume, keine Bäume in Parks, auf Privatgrund oder an Gewässern. Maße und Pflanzjahre stammen aus der Verwaltung und können Lücken haben.",
				"Wie Fällungen, Ersatz und Bilanz berechnet werden, steht unter „So rechnen wir“. Dort gibt es alle Daten zum Herunterladen.",
			],
		},
		{
			titel: "Technik und Lizenzen",
			absaetze: [
				"Das Baumbuch baut auf [Gieß den Kiez](https://github.com/technologiestiftung/giessdenkiez-de) auf, entwickelt von der Technologiestiftung Berlin und dem CityLAB Berlin. Der Code steht unter der MIT-Lizenz, Copyright © Technologiestiftung Berlin.",
				"Kartendaten © [OpenStreetMap](https://www.openstreetmap.org/copyright)-Mitwirkende, Kartendarstellung © Mapbox.",
			],
		},
		{
			titel: "Teil von Finkenwerder zählt",
			absaetze: [
				"Das Baumbuch gehört zu [finkenwerder-zaehlt.de](https://finkenwerder-zaehlt.de), das Verkehr und Lärm auf Finkenwerder mit offenen Daten sichtbar macht.",
				"[Impressum](https://finkenwerder-zaehlt.de/impressum.html) · [Datenschutz](https://finkenwerder-zaehlt.de/datenschutz.html)",
			],
		},
	],
};

const en: InfoText = {
	kopfzeile: "Finkenwerder zählt · About the Baumbuch",
	titel: "About the Baumbuch",
	untertitel:
		"A memory for Finkenwerder's street trees: what stands, what disappears, what gets replanted.",
	abschnitte: [
		{
			titel: "What it is about",
			absaetze: [
				"The city's street tree register only ever shows the current state. When a tree is felled, it silently drops out of the data. The Baumbuch keeps every yearly edition, so it stays visible which trees existed, which were felled and whether they were replaced.",
				"Every street tree gets its own sheet with a permanent address, for example baumbuch.finkenwerder-zaehlt.de/baum/H287-136-1.",
			],
		},
		{
			titel: "How to use it",
			absaetze: [
				"Map: every dot is a street tree. Click one to open its sheet.",
				"Filter: genus, species, trunk girth, planting year, crown and status can be combined. The link in the address bar contains the filter and can be shared.",
				"Messages: you can pin a message to any tree. No account needed, just a name.",
			],
		},
		{
			titel: "Rules for messages",
			absaetze: [
				"Every message is reviewed before it is published, usually within 48 hours.",
				"At most 500 characters. No advertising, no insults, no personal data of others.",
				"Every message can be reported. Moderators then review it again.",
				"We store name, text and time. We do not store IP addresses.",
			],
		},
		{
			titel: "Data",
			absaetze: [
				"The source is the [street tree register of the Free and Hanseatic City of Hamburg](https://metaver.de/trefferanzeige?cmd=doShowDocument&docuuid=C1C61928-C602-4E37-AF31-2D23901E2540), as of 1 January 2026, retrieved via the OGC interface api.hamburg.de. Finkenwerder has 1,609 trees.",
				"The register only covers street trees, not trees in parks, on private land or along waterways. Measurements and planting years come from the administration and may have gaps.",
				"How fellings, replacements and the balance are calculated is explained under “How we count”, with all data for download.",
			],
		},
		{
			titel: "Technology and licences",
			absaetze: [
				"The Baumbuch is built on [Gieß den Kiez](https://github.com/technologiestiftung/giessdenkiez-de), developed by Technologiestiftung Berlin and CityLAB Berlin. The code is MIT-licensed, copyright © Technologiestiftung Berlin.",
				"Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, map rendering © Mapbox.",
			],
		},
		{
			titel: "Part of Finkenwerder zählt",
			absaetze: [
				"The Baumbuch belongs to [finkenwerder-zaehlt.de](https://finkenwerder-zaehlt.de), which makes traffic and noise on Finkenwerder visible with open data.",
				"[Imprint](https://finkenwerder-zaehlt.de/impressum.html) · [Privacy](https://finkenwerder-zaehlt.de/datenschutz.html)",
			],
		},
	],
};

export function useInfoText(): InfoText {
	const language = useI18nStore((s) => s.language);
	return language === "en" ? en : de;
}
