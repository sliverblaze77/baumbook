import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { lebenslaeufe, standortKey, versionen, type Stand, type Version } from "./jahresstaende.ts";
import { ERWARTET, folgestand } from "./kuenstlicher-stand.ts";

function v(baumid: number, baumnummer: string, art: string, lng: number, stu: number): Version {
	return {
		baumid,
		baumnummer,
		gattung_deutsch: null,
		gattung_latein: null,
		art_deutsch: art,
		art_latein: art,
		pflanzjahr: null,
		stammumfang: stu,
		kronendurchmesser: null,
		strasse: "Teststraße",
		hausnummer: null,
		stadtteil: "Teststadt",
		bezirk: null,
		lng,
		lat: 53.5,
	};
}
const stand = (stichtag: string, liste: Version[]): Stand => ({
	stichtag,
	baeume: new Map(liste.map((x) => [x.baumid, x])),
});

// Wie der frühere Datenbanktest: 1 bleibt, 2 → Nachfolger 12 am selben Standort, 3 → 13 im Umkreis,
// 4 ohne Ersatz (15 zu weit weg), 5 Art geändert, 6 um 30 m verschoben
const alt = stand("1990-01-01", [
	v(1, "X9-1-1", "Tilia cordata", 9.8, 100),
	v(2, "X9-2-1", "Tilia cordata", 9.801, 150),
	v(3, "X9-3-1", "Acer platanoides", 9.802, 120),
	v(4, "X9-4-1", "Fraxinus excelsior", 9.803, 90),
	v(5, "X9-5-1", "Prunus avium", 9.804, 60),
	v(6, "X9-6-1", "Quercus robur", 9.805, 200),
]);
const neu = stand("1991-01-01", [
	v(1, "X9-1-1", "Tilia cordata", 9.8, 103),
	v(5, "X9-5-1", "Prunus serrulata", 9.804, 62),
	v(6, "X9-6-1", "Quercus robur", 9.80545, 201),
	{ ...v(12, "X9-2-2", "Tilia cordata", 9.80105, 18), lat: 53.50003 },
	v(13, "X9-77-1", "Acer campestre", 9.80215, 20),
	v(15, "X9-99-1", "Sorbus aria", 9.81, 20),
]);

test("M5: Standort-Schlüssel", () => {
	assert.equal(standortKey("H287-136-1"), "H287-136");
	assert.equal(standortKey("kaputt"), null);
});

test("M5: Vergleich zweier Stände", () => {
	const { baeume, vergleiche } = lebenslaeufe([neu, alt]);
	assert.deepEqual(vergleiche, [
		{
			stichtag: "1991-01-01",
			vergleich: "1990-01-01",
			stadtteil: null,
			verschwunden: 3,
			neu: 3,
			ersatz_erkannt: 2,
			art_geaendert: 1,
			verschoben: 1,
		},
	]);
	const b = (id: number) => baeume.get(id);
	assert.equal(b(2)?.status, "verschwunden");
	assert.equal(b(1)?.status, "aktiv");
	assert.deepEqual(b(1)?.jahresstaende.map((j) => j.stammumfang), [100, 103]);
	assert.equal(b(12)?.vorgaenger, 2, "Nachfolger am selben Standort");
	assert.equal(b(2)?.nachfolger, 12);
	assert.equal(b(13)?.vorgaenger, 3, "Nachfolger im Umkreis von 20 m");
	assert.equal(b(15)?.vorgaenger, null, "weiter entfernt ist kein Ersatz");
	assert.equal(b(4)?.nachfolger, null);
	assert.deepEqual(
		[...baeume.values()].flatMap((x) => x.ereignisse.map((e) => e.typ)).sort(),
		["art_geaendert", "ersatz_erkannt", "ersatz_erkannt", "kataster_entfernt", "kataster_entfernt", "kataster_entfernt"],
	);
	assert.deepEqual(lebenslaeufe([alt, neu]).vergleiche, vergleiche, "Reihenfolge der Eingabe egal");
});

test("M5: künstlicher Stand 2027 für Finkenwerder gegen ganz Hamburg 2026", async () => {
	const lesen = async (p: string) =>
		JSON.parse(gunzipSync(await readFile(new URL(p, import.meta.url))).toString("utf8"));
	const hamburg = await lesen("../../data/snapshots/2026-01-01/hamburg.geojson.gz");
	const fink = await lesen("../../data/snapshots/2026-01-01/finkenwerder.geojson.gz");
	const s2026: Stand = { stichtag: "2026-01-01", baeume: versionen(hamburg) };
	const s2027: Stand = {
		stichtag: "2027-01-01",
		stadtteil: "Finkenwerder",
		baeume: versionen({ features: folgestand(fink.features, 2027) }),
	};
	const { baeume, vergleiche } = lebenslaeufe([s2026, s2027]);
	const { verschwunden, neu: n, ersatz_erkannt, art_geaendert, verschoben } = vergleiche[0];
	assert.deepEqual({ verschwunden, neu: n, ersatz_erkannt, art_geaendert, verschoben }, ERWARTET);
	const ausserhalb = [...baeume.values()].filter((b) => b.aktuell.stadtteil !== "Finkenwerder");
	assert.ok(ausserhalb.every((b) => b.status === "aktiv"), "Teilstand lässt andere Stadtteile unberührt");
});
