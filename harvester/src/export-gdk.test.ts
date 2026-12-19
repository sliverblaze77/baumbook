import { test } from "node:test";
import assert from "node:assert/strict";
import { alter, pointOf } from "./export-gdk.ts";

test("alter: Pflanzjahr 0 oder leer ergibt leeres Alter", () => {
	assert.equal(alter(0, 2026), "");
	assert.equal(alter(null, 2026), "");
	assert.equal(alter(1978, 2026), 48);
});

test("pointOf: MultiPoint mit einem Punkt wird zum Punkt", () => {
	const f = {
		geometry: { type: "MultiPoint" as const, coordinates: [[9.866697798007605, 53.53539802909272]] },
		properties: { baumid: 100001102 },
	};
	assert.deepEqual(pointOf(f), [9.8666978, 53.535398]);
});
