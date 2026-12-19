import { describe, expect, it } from "vitest";
import { chronik } from "../../src/baumbook/chronik-logik";

const jahresstaende = (tage: string[]) =>
	tage.map((stichtag) => ({
		stichtag,
		stammumfang: null,
		kronendurchmesser: null,
		pflanzjahr: null,
	}));

describe("M5 Chronik", () => {
	it("F5: gefällter Baum zeigt Verschwinden und Nachfolger", () => {
		const e = chronik({
			pflanzjahr: 1951,
			jahresstaende: jahresstaende(["2026-01-01"]),
			ereignisse: [
				{ typ: "kataster_entfernt", payload: { stichtag: "2027-01-01" } },
			],
			nachfolger_baumnummer: "M175-7-2",
			nachfolger_art: "Winter-Linde",
		});
		expect(e.map((x) => x.art)).toEqual([
			"gepflanzt",
			"kataster",
			"entfernt",
			"ersetztDurch",
		]);
		expect(e[3]).toMatchObject({ datum: "2027-01-01", baumnummer: "M175-7-2" });
	});

	it("F5: Nachfolger nennt den Vorgänger nach seinem ersten Jahresstand", () => {
		const e = chronik({
			pflanzjahr: 2026,
			jahresstaende: jahresstaende(["2027-01-01"]),
			ereignisse: [
				{
					typ: "ersatz_erkannt",
					payload: {
						stichtag: "2027-01-01",
						vorgaenger_baumnummer: "M175-7-1",
					},
				},
			],
			vorgaenger_art: "Winter-Linde",
		});
		expect(e.map((x) => x.art)).toEqual([
			"gepflanzt",
			"kataster",
			"ersatzFuer",
		]);
		expect(e[2]).toMatchObject({
			baumnummer: "M175-7-1",
			baumart: "Winter-Linde",
		});
	});

	it("Art geändert steht beim Jahresstand, ohne Ereignisse bleibt die Chronik wie bisher", () => {
		const e = chronik({
			pflanzjahr: null,
			jahresstaende: jahresstaende(["2026-01-01", "2027-01-01"]),
			ereignisse: [
				{
					typ: "art_geaendert",
					payload: {
						stichtag: "2027-01-01",
						alt: { deutsch: "Kanadische Pappel", latein: null },
						neu: { deutsch: "Pyramiden-Pappel", latein: null },
					},
				},
			],
		});
		expect(e.map((x) => x.art)).toEqual([
			"kataster",
			"kataster",
			"artGeaendert",
		]);
		expect(chronik({ pflanzjahr: 1990, jahresstaende: [] }).length).toBe(1);
	});
});
