import { useI18nStore } from "../../i18n/i18n-store";

type Regeln = Record<string, number>;

export interface MethodikText {
	kopfzeile: string;
	titel: string;
	untertitel: string;
	grundsatzTitel: string;
	grundsatz: string[];
	quellenTitel: string;
	kataster: string;
	stadtteil: (name: string) => string;
	baeume: (n: string) => string;
	faelllisten: string;
	pruefsumme: string;
	quelle: string;
	regelnTitel: string;
	regeln: (r: Regeln) => { titel: string; text: string }[];
	handTitel: string;
	hand: (n: number) => string;
	vergleicheTitel: string;
	keinVergleich: string;
	spalten: {
		stand: string;
		verschwunden: string;
		neu: string;
		ersatz: string;
		art: string;
		verschoben: string;
	};
	downloadsTitel: string;
	downloads: { datei: string; text: string }[];
	nachrechnenTitel: string;
	nachrechnen: string;
	laden: string;
}

const de: MethodikText = {
	kopfzeile: "Finkenwerder zählt · Baumbuch",
	titel: "So rechnen wir",
	untertitel:
		"Jede Zahl im Baumbuch lässt sich aus öffentlichen Quellen nachrechnen.",
	grundsatzTitel: "Grundsatz",
	grundsatz: [
		"Ein offenes Skript erzeugt alle Daten der Seite aus drei Eingaben: den gesicherten Jahresständen des Straßenbaumkatasters, den Fälllisten des Bezirks und wenigen händischen Zuordnungen mit Begründung.",
		"Gleiche Eingaben ergeben immer dieselben Dateien. Bei jeder Änderung rechnet ein automatischer Prüflauf alles neu und vergleicht es mit dem, was hier veröffentlicht ist.",
	],
	quellenTitel: "Quellen",
	kataster: "Straßenbaumkataster Hamburg",
	stadtteil: (name) => `nur ${name}`,
	baeume: (n) => `${n} Bäume`,
	faelllisten: "Fälllisten",
	pruefsumme: "SHA-256",
	quelle: "Quelle",
	regelnTitel: "Regeln",
	regeln: (r) => [
		{
			titel: "Gefällt",
			text: "Ein Baum gilt als gefällt, wenn er im neuen Jahresstand fehlt. Das Kataster sagt nicht, warum ein Baum fehlt. Deshalb heißt der Status „nicht mehr im Kataster“.",
		},
		{
			titel: "Ersatz erkannt",
			text: `Ein neuer Baum gilt als Ersatz, wenn er am selben Standort steht (gleicher Standortschlüssel in der Baumnummer) oder höchstens ${r.ersatz_umkreis_m} m vom gefällten Baum entfernt. Jeder gefällte Baum hat höchstens einen Nachfolger.`,
		},
		{
			titel: "Verschoben",
			text: `Bleibt die Baumnummer gleich, liegt der Punkt aber mehr als ${r.verschoben_ab_m} m entfernt, zählen wir den Baum als verschoben, nicht als gefällt.`,
		},
		{
			titel: "Zuordnung zur Fällliste",
			text: `Die Fällliste nennt Straße, Baumart und Stammumfang, aber keine Baumnummer. Wir suchen in derselben Straße Bäume derselben Gattung und vergleichen den Stammumfang. Eindeutig: der beste Kandidat weicht höchstens ${r.eindeutig_bis_cm} cm ab und kein zweiter ist ebenso nah, oder die Hausnummer bestätigt ihn. Wahrscheinlich: der beste Kandidat weicht höchstens ${r.max_abweichung_cm} cm ab. Mehrdeutige Treffer zählen nicht als „steht auf der Fällliste“. Bei Spannen gilt eine Toleranz von ${r.spanne_toleranz_cm} cm.`,
		},
		{
			titel: "Bilanz",
			text: "Die Bilanz zählt je Straße die Fällungen der Listen, den zugesagten Ersatz, die tatsächlich verschwundenen Bäume und den erkannten Ersatz. Die Differenz ist zugesagter minus erkannter Ersatz.",
		},
	],
	handTitel: "Händische Entscheidungen",
	hand: (n) =>
		`Wo die Regeln keinen eindeutigen Baum finden, entscheidet die Redaktion. Zurzeit sind es ${n} Zuordnungen. Jede steht mit Begründung in der Datei data/faelllisten/manuelle-zuordnungen.json und wird nur über einen geprüften Pull Request geändert.`,
	vergleicheTitel: "Vergleiche der Jahresstände",
	keinVergleich:
		"Bisher gibt es einen Jahresstand. Der erste Vergleich folgt mit dem Stand vom 1. Januar 2027.",
	spalten: {
		stand: "Stand",
		verschwunden: "Nicht mehr da",
		neu: "Neu",
		ersatz: "Ersatz erkannt",
		art: "Art geändert",
		verschoben: "Verschoben",
	},
	downloadsTitel: "Daten herunterladen",
	downloads: [
		{ datei: "bilanz.csv", text: "Bilanz je Straße (Tabelle)" },
		{ datei: "faellliste.csv", text: "Fälllisten mit Zuordnung (Tabelle)" },
		{
			datei: "karte.geojson",
			text: "Alle Bäume im Gebiet mit Status (GeoJSON)",
		},
		{ datei: "stand.json", text: "Quellen, Prüfsummen und Regeln (JSON)" },
	],
	nachrechnenTitel: "Selbst nachrechnen",
	nachrechnen:
		"Mit Node.js 22 im Ordner harvester: npm run baumbuch:pruefen. Der Befehl rechnet alle Dateien neu und meldet jede Abweichung.",
	laden: "Wird geladen …",
};

const en: MethodikText = {
	kopfzeile: "Finkenwerder zählt · Baumbuch",
	titel: "How we count",
	untertitel:
		"Every number in the Baumbuch can be recomputed from public sources.",
	grundsatzTitel: "Principle",
	grundsatz: [
		"An open script produces all data on this site from three inputs: the saved yearly editions of the street tree register, the district's felling lists and a few manual matches with a stated reason.",
		"The same inputs always give the same files. On every change, an automatic check recomputes everything and compares it with what is published here.",
	],
	quellenTitel: "Sources",
	kataster: "Hamburg street tree register",
	stadtteil: (name) => `${name} only`,
	baeume: (n) => `${n} trees`,
	faelllisten: "Felling lists",
	pruefsumme: "SHA-256",
	quelle: "Source",
	regelnTitel: "Rules",
	regeln: (r) => [
		{
			titel: "Felled",
			text: "A tree counts as felled when it is missing from the new yearly edition. The register does not say why a tree is missing, so the status reads “no longer in the register”.",
		},
		{
			titel: "Replacement detected",
			text: `A new tree counts as a replacement if it stands at the same site (same site key in the tree number) or at most ${r.ersatz_umkreis_m} m from the felled tree. Each felled tree has at most one successor.`,
		},
		{
			titel: "Moved",
			text: `If the tree number stays the same but the point moves more than ${r.verschoben_ab_m} m, the tree counts as moved, not felled.`,
		},
		{
			titel: "Matching the felling list",
			text: `The felling list gives street, species and trunk girth, but no tree number. We look for trees of the same genus in the same street and compare trunk girth. Unique: the best candidate is within ${r.eindeutig_bis_cm} cm and no second one is as close, or the house number confirms it. Likely: the best candidate is within ${r.max_abweichung_cm} cm. Ambiguous matches do not count as “on the felling list”. Ranges get a tolerance of ${r.spanne_toleranz_cm} cm.`,
		},
		{
			titel: "Balance",
			text: "Per street, the balance counts the listed fellings, the promised replacements, the trees actually gone and the detected replacements. The difference is promised minus detected replacements.",
		},
	],
	handTitel: "Manual decisions",
	hand: (n) =>
		`Where the rules find no unique tree, the editors decide. There are currently ${n} such matches. Each one is recorded with its reason in data/faelllisten/manuelle-zuordnungen.json and only changes through a reviewed pull request.`,
	vergleicheTitel: "Comparisons of yearly editions",
	keinVergleich:
		"So far there is one yearly edition. The first comparison follows with the edition of 1 January 2027.",
	spalten: {
		stand: "Edition",
		verschwunden: "Gone",
		neu: "New",
		ersatz: "Replacement detected",
		art: "Species changed",
		verschoben: "Moved",
	},
	downloadsTitel: "Download the data",
	downloads: [
		{ datei: "bilanz.csv", text: "Balance per street (table)" },
		{ datei: "faellliste.csv", text: "Felling lists with matches (table)" },
		{
			datei: "karte.geojson",
			text: "All trees in the area with status (GeoJSON)",
		},
		{ datei: "stand.json", text: "Sources, checksums and rules (JSON)" },
	],
	nachrechnenTitel: "Recompute it yourself",
	nachrechnen:
		"With Node.js 22 in the harvester folder: npm run baumbuch:pruefen. It recomputes all files and reports every difference.",
	laden: "Loading …",
};

export function useMethodikText(): MethodikText {
	const sprache = useI18nStore((s) => s.language);
	return sprache === "en" ? en : de;
}
