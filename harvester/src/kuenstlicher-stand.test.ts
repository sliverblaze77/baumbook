import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { AENDERUNGEN, ERWARTET, folgestand } from "./kuenstlicher-stand.ts";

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
