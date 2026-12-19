import { useI18nStore } from "../i18n/i18n-store";

interface TitelblattText {
	kopfzeile: string;
	titel: string;
	untertitel: string;
	abschnitte: { titel: string; text: string }[];
	aufschlagen: string;
	fusszeile: string;
}

const de: TitelblattText = {
	kopfzeile: "Finkenwerder zählt · Band I",
	titel: "Das Baumbook",
	untertitel: "1.609 Blätter, eines für jeden Straßenbaum in Finkenwerder.",
	abschnitte: [
		{
			titel: "Atlas",
			text: "Jeder Punkt auf der Karte ist ein Straßenbaum. Ein Klick schlägt sein Blatt auf: Art, Pflanzjahr, Stammumfang und Krone.",
		},
		{
			titel: "Gedächtnis",
			text: "Das Kataster zeigt nur den aktuellen Stand. Wir heben jeden Jahresstand auf, damit Fällungen und Ersatzpflanzungen sichtbar bleiben.",
		},
		{
			titel: "Nachrichten",
			text: "Pinne einem Baum eine Nachricht an. Nach kurzer Prüfung lesen sie alle, die sein Blatt aufschlagen.",
		},
	],
	aufschlagen: "Baumbook aufschlagen",
	fusszeile:
		"Datengrundlage: Straßenbaumkataster der Freien und Hansestadt Hamburg, Stand 1. Januar 2026. Technische Basis: Gieß den Kiez von der Technologiestiftung Berlin / CityLAB Berlin (MIT-Lizenz).",
};

const en: TitelblattText = {
	kopfzeile: "Finkenwerder zählt · Volume I",
	titel: "The Baumbook",
	untertitel: "1,609 sheets, one for every street tree in Finkenwerder.",
	abschnitte: [
		{
			titel: "Atlas",
			text: "Every dot on the map is a street tree. Click one to open its sheet: species, planting year, trunk girth and crown.",
		},
		{
			titel: "Memory",
			text: "The register only shows the current state. We keep every yearly edition so that fellings and replacements stay visible.",
		},
		{
			titel: "Messages",
			text: "Pin a message to a tree. After a short review, everyone who opens its sheet can read it.",
		},
	],
	aufschlagen: "Open the Baumbook",
	fusszeile:
		"Data: street tree register of the Free and Hanseatic City of Hamburg, as of 1 January 2026. Built on Gieß den Kiez by Technologiestiftung Berlin / CityLAB Berlin (MIT licence).",
};

export function useTitelblattText(): TitelblattText {
	const language = useI18nStore((s) => s.language);
	return language === "en" ? en : de;
}
