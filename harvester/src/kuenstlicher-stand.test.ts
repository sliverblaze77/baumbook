import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { AENDERUNGEN, ERWARTET, folgestand } from "./kuenstlicher-stand.ts";
import { feature } from "./export-karte.ts";

const SNAPSHOT = new URL("../../data/snapshots/2026-01-01/finkenwerder.geojson.gz", import.meta.url);

test("M5: künstlicher Folgestand enthält genau die geplanten Änderungen", async () => {
	const fc = JSON.parse(gunzipSync(await readFile(SNAPSHOT)).toString("utf8"));
	const alt = fc.features;
	const neu = folgestand(alt, 2027);
	const altIds = new Set(alt.map((f: { properties: { baumid: number } }) => f.properties.baumid));
	const neuIds = new Set(neu.map((f) => f.properties.baumid));
	assert.equal([...altIds].filter((id) => !neuIds.has(id)).length, ERWARTET.verschwunden);
	assert.equal([...neuIds].filter((id) => !altIds.has(id)).length, ERWARTET.neu);
	assert.equal(neu.length, alt.length - ERWARTET.verschwunden + ERWARTET.neu);
	const nachfolger = neu.find((f) => f.properties.baumnummer === "M175-7-2");
	assert.ok(nachfolger, "Nachfolger am selben Standort");
	assert.equal(nachfolger.properties.pflanzjahr, 2026);
	const art = neu.find((f) => f.properties.baumnummer === AENDERUNGEN.artGeaendert);
	assert.equal(art?.properties.art_deutsch, "Pyramiden-Pappel");
	assert.ok(neu.every((f) => f.properties.daten_aus_vorjahr === 2027));
});

test("M5: Kartenquelle behält ehemalige Bäume und markiert Ersatz", () => {
	const basis = {
		baumid: 1,
		baumnummer: "X1-1-1",
		gattung_deutsch: "Linde",
		art_deutsch: "Winter-Linde",
		pflanzjahr: 0,
		stammumfang: 120,
		kronendurchmesser: null,
		stadtteil: "Finkenwerder",
		lng: 9.86,
		lat: 53.53,
	};
	const weg = feature({ ...basis, status: "verschwunden", ersatz: false }, 2027);
	assert.equal(weg.properties.status, "verschwunden");
	assert.equal(weg.properties.pflanzjahr, null);
	const ersatz = feature({ ...basis, baumid: 2, pflanzjahr: 2026, status: "aktiv", ersatz: true }, 2027);
	assert.equal(ersatz.properties.ersatz, true);
	assert.equal(ersatz.properties.age, 1);
	assert.equal(ersatz.properties.id, "2");
});
