import { expect, test } from "vitest";
import {
	baumnummerAusPfad,
	blattLink,
	formatStichtag,
	formatZahl,
} from "../../src/baumbook/format";

test("F3: /baum/<baumnummer> wird erkannt", () => {
	expect(baumnummerAusPfad("/baum/H287-136-1")).toBe("H287-136-1");
	expect(baumnummerAusPfad("/baum/H287-136-1/")).toBe("H287-136-1");
	expect(baumnummerAusPfad("/baum/")).toBeNull();
	expect(baumnummerAusPfad("/map")).toBeNull();
});

test("F3: teilbarer Link zum Blatt", () => {
	expect(
		blattLink("H287-136-1", "https://baumbook.finkenwerder-zaehlt.de"),
	).toBe("https://baumbook.finkenwerder-zaehlt.de/baum/H287-136-1");
});

test("Maße und Stichtage auf Deutsch", () => {
	expect(formatZahl(235, "cm", "de")).toBe("235 cm");
	expect(formatZahl(1609.5, "m", "de")).toBe("1.609,5 m");
	expect(formatZahl(null, "cm", "de")).toBeNull();
	expect(formatStichtag("2026-01-01", "de")).toBe("1. Januar 2026");
});
