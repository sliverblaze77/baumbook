import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { baumbuch, eingabenLesen, type Eingaben } from "./baumbuch.ts";
import { versionen } from "./jahresstaende.ts";
import { folgestand } from "./kuenstlicher-stand.ts";

const eingaben = await eingabenLesen("Finkenwerder");
const dateien = baumbuch(eingaben);
const json = (pfad: string) => JSON.parse(dateien.get(pfad) ?? "null");

interface BilanzZeile {
	stadtteil: string;
	faellungen: number;
	ersatz_zugesagt: number;
	gefaellt: number;
	ersatz_erkannt: number;
	differenz: number;
}
const summe = (zeilen: BilanzZeile[], feld: keyof BilanzZeile) =>
	zeilen.reduce((s, z) => s + (z[feld] as number), 0);

test("F6: Bilanz aus den Fälllisten", () => {
	const b = json("bilanz.json") as BilanzZeile[];
	assert.equal(summe(b, "faellungen"), 142);
	assert.equal(summe(b, "ersatz_zugesagt"), 97, "Vorarbeit zählt 99 (Spanne Sievekingsallee)");
	const fink = b.filter((z) => z.stadtteil === "Finkenwerder");
	assert.equal(summe(fink, "faellungen"), 20);
	assert.equal(summe(fink, "ersatz_zugesagt"), 17);
	assert.equal(json("faellliste.json").length, 111);
});

test("F1: Karte und Baumblätter für Finkenwerder", () => {
	const karte = json("karte.geojson");
	assert.equal(karte.features.length, 1609);
	const nummern = json("baumnummern.json") as Record<string, number>;
	const id = nummern["F123-47-1"];
	assert.ok(id, "Baum von der Fällliste hat eine Nummer");
	const blatt = json(`baum/${id}.json`);
	assert.equal(blatt.baumnummer, "F123-47-1");
	assert.ok(blatt.faellliste.length > 0, "Blatt nennt die Fällliste");
	// Jeder Fälllisten-Baum hat ein Blatt, auch außerhalb Finkenwerders
	for (const z of json("faellliste.json")) {
		if (z.baumid !== null) assert.ok(dateien.has(`baum/${z.baumid}.json`), `Blatt für ${z.baumnummer}`);
	}
});

test("Nachvollziehbarkeit: gleiche Eingaben, gleiche Dateien", () => {
	const nochmal = baumbuch(eingaben);
	assert.deepEqual([...nochmal.keys()], [...dateien.keys()]);
	for (const [pfad, inhalt] of dateien) assert.equal(nochmal.get(pfad), inhalt, pfad);
	const stand = json("stand.json");
	assert.equal(stand.staende[0].sha256, eingaben.staende[0].meta.sha256_ungepackt);
	assert.equal(stand.faelllisten.length, 2);
});

test("M5: künstlicher Stand 2027 erscheint auf Karte, Blättern und in der Bilanz", async () => {
	const fink = JSON.parse(
		gunzipSync(
			await readFile(new URL("../../data/snapshots/2026-01-01/finkenwerder.geojson.gz", import.meta.url)),
		).toString("utf8"),
	);
	const features = folgestand(fink.features, 2027);
	const mit2027: Eingaben = {
		...eingaben,
		staende: [
			...eingaben.staende,
			{
				meta: {
					stichtag: "2027-01-01",
					quelle_url: "test",
					anzahl: features.length,
					sha256_ungepackt: "test",
					filter: { stadtteil: "Finkenwerder" },
				},
				features,
				stand: { stichtag: "2027-01-01", stadtteil: "Finkenwerder", baeume: versionen({ features }) },
			},
		],
	};
	const d = baumbuch(mit2027);
	const lies = (p: string) => JSON.parse(d.get(p) ?? "null");
	const karte = lies("karte.geojson").features as { properties: { status: string; ersatz: boolean } }[];
	assert.equal(karte.filter((f) => f.properties.status === "verschwunden").length, 4);
	assert.equal(karte.filter((f) => f.properties.ersatz).length, 2);
	const ersatz = karte.find((f) => f.properties.ersatz) as unknown as { properties: { id: string } };
	const blatt = lies(`baum/${ersatz.properties.id}.json`);
	assert.ok(blatt.vorgaenger_baumnummer, "Ersatzbaum nennt seinen Vorgänger");
	assert.ok(d.has(`baum/${lies("baumnummern.json")[blatt.vorgaenger_baumnummer]}.json`), "Vorgänger hat ein Blatt");
	const fb = (lies("bilanz.json") as BilanzZeile[]).filter((z) => z.stadtteil === "Finkenwerder");
	assert.deepEqual([summe(fb, "gefaellt"), summe(fb, "ersatz_erkannt"), summe(fb, "differenz")], [4, 2, 15]);
	assert.equal(lies("stand.json").vergleiche.length, 1);
});
