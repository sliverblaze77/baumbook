import { describe, expect, it } from "vitest";
import {
	bilanzCsv,
	bilanzSumme,
	ersatzZugesagt,
	offen,
	stadtteile,
	stuText,
	zuordnungGilt,
	type BilanzZeile,
} from "../../src/baumbuch/faellliste/faellliste-logik";

const bilanz: BilanzZeile[] = [
	{
		bezirk: "Hamburg-Mitte",
		stadtteil: "Finkenwerder",
		strasse: "Neßdeich",
		faellungen: 3,
		ersatz_zugesagt: 2,
		altbaum_steht: 3,
		gefaellt: 0,
		ersatz_erkannt: 0,
		differenz: 2,
		listen: "Fällliste Hamburg-Mitte, Stand 29.09.2026",
	},
	{
		bezirk: "Hamburg-Mitte",
		stadtteil: "Billstedt",
		strasse: "Öjendorfer Weg; Nord",
		faellungen: 4,
		ersatz_zugesagt: 1,
		altbaum_steht: 2,
		gefaellt: 1,
		ersatz_erkannt: 1,
		differenz: 0,
		listen: 'Liste "A"',
	},
];

const kopf: Record<keyof BilanzZeile, string> = {
	bezirk: "Bezirk",
	stadtteil: "Stadtteil",
	strasse: "Straße",
	faellungen: "Fällungen",
	ersatz_zugesagt: "Ersatz zugesagt",
	altbaum_steht: "Altbaum steht",
	gefaellt: "Gefällt",
	ersatz_erkannt: "Ersatz erkannt",
	differenz: "Differenz",
	listen: "Listen",
};

describe("M4 Fällliste", () => {
	it("F4: nur eindeutige, wahrscheinliche und geprüfte Zuordnungen gelten", () => {
		expect(zuordnungGilt("eindeutig")).toBe(true);
		expect(zuordnungGilt("wahrscheinlich")).toBe(true);
		expect(zuordnungGilt("manuell")).toBe(true);
		expect(zuordnungGilt("mehrdeutig")).toBe(false);
		expect(zuordnungGilt("nur_strasse")).toBe(false);
		expect(zuordnungGilt("kein_treffer")).toBe(false);
	});

	it("F5: ungeklärte Zuordnungen gehen an die Redaktion", () => {
		expect(offen({ qualitaet: "mehrdeutig", geprueft: false })).toBe(true);
		expect(offen({ qualitaet: "kein_treffer", geprueft: true })).toBe(false);
		expect(offen({ qualitaet: "eindeutig", geprueft: false })).toBe(false);
	});

	it("F4: Ersatz und Stammumfang wie in der Liste", () => {
		expect(ersatzZugesagt({ ersatz_zugesagt: 1 })).toBe(true);
		expect(ersatzZugesagt({ ersatz_zugesagt: 0 })).toBe(false);
		expect(ersatzZugesagt({ ersatz_zugesagt: null })).toBe(null);
		expect(stuText({ stu: 150, stu_von: null, stu_bis: null })).toBe("150 cm");
		expect(stuText({ stu: null, stu_von: 80, stu_bis: 120 })).toBe("80–120 cm");
	});

	it("F6: Bilanz summiert und exportiert als CSV", () => {
		expect(bilanzSumme(bilanz)).toEqual({
			faellungen: 7,
			ersatz_zugesagt: 3,
			altbaum_steht: 5,
			gefaellt: 1,
			ersatz_erkannt: 1,
			differenz: 2,
		});
		expect(stadtteile(bilanz)).toEqual(["Billstedt", "Finkenwerder"]);
		const csv = bilanzCsv(bilanz, kopf);
		const zeilen = csv
			.replace(/^\uFEFF/, "")
			.trimEnd()
			.split("\r\n");
		expect(csv.startsWith("\uFEFF")).toBe(true);
		expect(zeilen).toHaveLength(3);
		expect(zeilen[0]).toBe(
			"Bezirk;Stadtteil;Straße;Fällungen;Ersatz zugesagt;Altbaum steht;Gefällt;Ersatz erkannt;Differenz;Listen",
		);
		expect(zeilen[1]).toBe(
			"Hamburg-Mitte;Finkenwerder;Neßdeich;3;2;3;0;0;2;Fällliste Hamburg-Mitte, Stand 29.09.2026",
		);
		expect(zeilen[2]).toBe(
			'Hamburg-Mitte;Billstedt;"Öjendorfer Weg; Nord";4;1;2;1;1;0;"Liste ""A"""',
		);
	});
});
