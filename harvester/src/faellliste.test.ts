import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
	baeumeDerZeile,
	eintraegeLesen,
	ersatzAnzahlJa,
	katasterBaeume,
	listenZuordnen,
	strasseTeilen,
	type Eintrag,
} from "./faellliste.ts";

const root = new URL("../../", import.meta.url);
const lesen = (p: string) => readFileSync(new URL(p, root), "utf8");

test("Einträge lesen: Stadtteil, Kennung, Spalten, Folgezeilen", () => {
	const text = [
		"Horn",
		"Nr.    Straße/Grünanlage        Baumart    Stck.   STU./cm    Schadbild/Anlaß    Ersatzpflanzung",
		" 11 S Sandkamp                  Linden       2    102/117     absterbend          ja",
		"12 S Sievekingsallee, vor dem Horner Kreisel",
		"                                Pappel       3    315-356     akute Bruchgefahr   1 x ja u. 2 x nein dichter Bestand",
		"13 G Hertogestraße              Ahorn        1      266       Stammfäule, Pilz    ja",
	].join("\n");
	const e = eintraegeLesen(text);
	assert.equal(e.length, 3);
	assert.deepEqual(
		e.map((x) => [x.stadtteil, x.nr, x.kennung, x.strasse_roh, x.stueck, x.ersatz_anzahl_ja]),
		[
			["Horn", 11, "S", "Sandkamp", 2, 2],
			["Horn", 12, "S", "Sievekingsallee, vor dem Horner Kreisel", 3, 1],
			["Horn", 13, "G", "Hertogestraße", 1, 1],
		],
	);
});

test("Bäume je Zeile: Einzelwerte, Spannen, Arten paarweise", () => {
	const z = (stu_roh: string, stueck: number, baumart_roh = "Linde") =>
		baeumeDerZeile({ stu_roh, stueck, baumart_roh } as Eintrag);
	assert.deepEqual(z("135 u. 134", 2).map((b) => b.stu), [135, 134]);
	assert.deepEqual(z("200/160", 1).map((b) => b.stu), [200]);
	assert.deepEqual(z("222 u.367", 4)[0], { position: 1, baumart: "Linde", stu: null, stu_von: 222, stu_bis: 367, anzahl: 4 });
	assert.deepEqual(z("85 u. 100", 2, "Linde un Mamutbaum").map((b) => b.baumart), ["Linde", "Mammutbaum"]);
});

test("Straße, Hausnummer und zugesagter Ersatz", () => {
	assert.deepEqual(strasseTeilen("Neßdeich g36"), { name: "Neßdeich", hausnummer: "g36" });
	assert.deepEqual(strasseTeilen("Eiffestraße ggü. 506"), { name: "Eiffestraße", hausnummer: "ggü. 506" });
	assert.deepEqual(strasseTeilen("Billhohner Deich / Bei der Grünen Brücke"), { name: "Billhohner Deich", hausnummer: null });
	assert.equal(ersatzAnzahlJa("1 x ja u. 2 x nein dichter Bestand", 3), 1);
	assert.equal(ersatzAnzahlJa("nein, dichter Bestand", 2), 0);
	assert.equal(ersatzAnzahlJa("Ja", 2), 2);
});

test("M4-Abnahme: Zuordnung reproduziert die Bilanz der Vorarbeit", () => {
	const fc = JSON.parse(gunzipSync(readFileSync(new URL("data/snapshots/2026-01-01/hamburg.geojson.gz", root))).toString());
	const ergebnis = listenZuordnen(
		[
			{ stand: "2025-10", text: lesen("data/faelllisten/2025-10_hamburg-mitte.txt") },
			{ stand: "2026-09-29", text: lesen("data/faelllisten/2026-09-29_hamburg-mitte.txt") },
		],
		katasterBaeume(fc),
		JSON.parse(lesen("data/faelllisten/manuelle-zuordnungen.json")),
	);
	const eigen = ergebnis.flatMap((l) =>
		l.zuordnungen.flatMap((z) => z.baeume.map((b) => [l.stand, b.baum?.baumnummer ?? "", b.qualitaet, b.anzahl])),
	);
	const ref = lesen("harvester/test/fixtures/bilanz-vorarbeit.tsv")
		.trim()
		.split("\n")
		.slice(1)
		.map((l) => l.split("\t"))
		.map((r) => [r[0], r[6], r[7], Number(r[5])]);
	assert.equal(eigen.reduce((s, r) => s + (r[3] as number), 0), 142, "142 Straßenbäume");
	const sortiert = (rows: (string | number)[][]) => rows.map((r) => r.join("|")).sort();
	assert.deepEqual(sortiert(eigen), sortiert(ref));
});
