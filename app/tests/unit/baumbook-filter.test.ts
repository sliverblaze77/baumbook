import { describe, expect, it } from "vitest";
import {
	anzahlAktiv,
	anzahlTreffer,
	filterZuHash,
	hashZuFilter,
	kartenAusdruck,
	leererFilter,
	passt,
	trefferRahmen,
	zaehlen,
	type BaumMerkmale,
} from "../../src/baumbuch/filter/filter-logik";

const baeume: BaumMerkmale[] = [
	{
		gattung: "Linde",
		art: "Winter-Linde",
		stammumfang: 120,
		pflanzjahr: 1975,
		krone: 8,
		status: "aktiv",
	},
	{
		gattung: "Linde",
		art: "Kaiser-Linde",
		stammumfang: 450,
		pflanzjahr: 1930,
		krone: 16,
		status: "aktiv",
	},
	{
		gattung: "Pappel",
		art: "Balsam-Pappel",
		stammumfang: 235,
		pflanzjahr: 1978,
		krone: 15,
		status: "aktiv",
	},
	{
		gattung: "Ahorn",
		art: "Spitz-Ahorn",
		stammumfang: null,
		pflanzjahr: null,
		krone: null,
		status: "verschwunden",
	},
];

describe("F2 Filter", () => {
	it("ohne Filter passen alle Bäume, die Karte bekommt keinen Ausdruck", () => {
		const f = leererFilter();
		expect(anzahlTreffer(baeume, f)).toBe(4);
		expect(kartenAusdruck(f)).toBeNull();
		expect(anzahlAktiv(f)).toBe(0);
		expect(filterZuHash(f)).toBe("");
	});

	it("Filter sind kombinierbar: Gattung oder Art, dazu Maße", () => {
		const f = {
			...leererFilter(),
			gattungen: ["Linde"],
			arten: ["Balsam-Pappel"],
		};
		expect(anzahlTreffer(baeume, f)).toBe(3);
		const mitUmfang = { ...f, stammumfang: { min: 200, max: 400 } };
		// 400 ist das obere Ende und heißt "und mehr": Kaiser-Linde (450) zählt mit
		expect(baeume.filter((b) => passt(b, mitUmfang)).map((b) => b.art)).toEqual(
			["Kaiser-Linde", "Balsam-Pappel"],
		);
		expect(anzahlAktiv(mitUmfang)).toBe(2);
	});

	it("Pflanzjahr ist nach oben geschlossen, unbekannte Werte fallen bei aktivem Bereich heraus", () => {
		const f = { ...leererFilter(), pflanzjahr: { min: 1970, max: 1976 } };
		expect(baeume.filter((b) => passt(b, f)).map((b) => b.art)).toEqual([
			"Winter-Linde",
		]);
	});

	it("Status filtert", () => {
		const f = { ...leererFilter(), status: ["verschwunden"] };
		expect(anzahlTreffer(baeume, f)).toBe(1);
	});

	it("Filter im URL-Hash teilbar und wiederherstellbar", () => {
		const f = {
			...leererFilter(),
			gattungen: ["Linde", "Ahorn"],
			krone: { min: 5, max: 25 },
			status: ["aktiv"],
		};
		const hash = filterZuHash(f);
		expect(hash).toBe("#gattung=Linde%2CAhorn&krone=5-25&status=aktiv");
		expect(hashZuFilter(hash)).toEqual(f);
	});

	it("unsinnige Werte im Hash werden auf die Grenzen gezogen", () => {
		const f = hashZuFilter("#stu=900-20&jahr=abc");
		expect(f.stammumfang).toEqual({ min: 400, max: 400 });
		expect(f.pflanzjahr).toEqual(leererFilter().pflanzjahr);
	});

	it("zählt Auswahlwerte, häufigste zuerst", () => {
		expect(zaehlen(baeume, "gattung")).toEqual([
			{ wert: "Linde", anzahl: 2 },
			{ wert: "Ahorn", anzahl: 1 },
			{ wert: "Pappel", anzahl: 1 },
		]);
	});

	it("Fällliste und Beiträge: Schalter mit Kontext aus der Datenbank, im Hash teilbar", () => {
		const mitId: BaumMerkmale[] = [
			{ id: "1", gattung: "Linde" },
			{ id: "2", gattung: "Linde" },
			{ id: "3", gattung: "Esche" },
		];
		const kontext = {
			mitBeitraegen: new Set(["2", "3"]),
			aufFaellliste: new Set(["1", "3"]),
		};
		const f = { ...leererFilter(), faellliste: true, beitraege: true };
		expect(mitId.filter((b) => passt(b, f, kontext)).map((b) => b.id)).toEqual([
			"3",
		]);
		expect(
			anzahlTreffer(mitId, { ...leererFilter(), beitraege: true }, kontext),
		).toBe(2);
		expect(anzahlAktiv(f)).toBe(2);
		expect(filterZuHash(f)).toBe("#faellliste=1&beitraege=1");
		expect(hashZuFilter("#faellliste=1&beitraege=1")).toEqual(f);
		const ausdruck = JSON.stringify(kartenAusdruck(f, kontext));
		expect(ausdruck).toContain('["literal",["2","3"]]');
		expect(ausdruck).toContain('["literal",["1","3"]]');
	});
});

describe("trefferRahmen (F2: Treffer auf der Karte finden)", () => {
	const mitLage: BaumMerkmale[] = [
		{ gattung: "Linde", lng: 9.84, lat: 53.53 },
		{ gattung: "Linde", lng: 9.86, lat: 53.54 },
		{ gattung: "Eiche", lng: 9.9, lat: 53.6 },
		{ gattung: "Eiche" },
	];

	it("umschließt alle Treffer mit Lage und zählt sie", () => {
		const f = { ...leererFilter(), gattungen: ["Linde"] };
		expect(trefferRahmen(mitLage, f)).toEqual({
			rahmen: [
				[9.84, 53.53],
				[9.86, 53.54],
			],
			anzahl: 2,
		});
	});

	it("ein einzelner Treffer ergibt einen Punkt-Rahmen", () => {
		const f = { ...leererFilter(), gattungen: ["Eiche"] };
		expect(trefferRahmen(mitLage, f)?.anzahl).toBe(1);
	});

	it("ohne Treffer null", () => {
		const f = { ...leererFilter(), gattungen: ["Buche"] };
		expect(trefferRahmen(mitLage, f)).toBeNull();
	});
});
