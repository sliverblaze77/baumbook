import { useEffect, useRef } from "react";
import type {
	CircleLayerSpecification,
	Expression,
	Map as MapboxMap,
} from "mapbox-gl";
import { useMapStore } from "../../components/map/map-store";
import { useUrlState } from "../../components/router/store";
import { useBaumFilterStore } from "./filter-store";
import { useTreeStore } from "../../components/tree-detail/stores/tree-store";
import {
	FilterKontext,
	kartenAusdruck,
	BaumFilter,
	trefferRahmen,
} from "./filter-logik";

/** Farbe für Bäume auf einer Fällliste (Konzept: orange) */
export const FAELLLISTE_FARBE = "#d9741f";

/** Ring um Filtertreffer, damit einzelne Bäume auch weit herausgezoomt auffallen */
export const TREFFER_FARBE = "#8a3b12";

/** Bis zu so vielen Treffern zoomt die Karte nach einer Filteränderung heran. */
const HERANZOOMEN_BIS = 300;

type Radius = { base: number; stops: [number, number][] };
const RADIUS: Radius = {
	base: 1.75,
	stops: [
		[11, 1],
		[22, 100],
	],
};
const STRICH: Radius = {
	base: 1.75,
	stops: [
		[13, 0.5],
		[18, 2],
	],
};

/**
 * Punktfarben laut Konzept über der Baumebene von Gieß den Kiez:
 * verschwunden grau und hohl, Ersatz erkannt grün mit Ring, auf Fällliste orange.
 * Klicks gehen weiter an die Ebene „trees“ darunter.
 */
const EBENEN = [
	{
		id: "trees-ehemalig",
		paint: {
			"circle-pitch-alignment": "map",
			"circle-radius": RADIUS,
			"circle-color": "#f4eee2",
			"circle-stroke-color": "#8a8174",
			"circle-stroke-width": STRICH,
		},
	},
	{
		id: "trees-ersatz",
		paint: {
			"circle-pitch-alignment": "map",
			"circle-radius": {
				base: 1.75,
				stops: [
					[11, 2],
					[22, 120],
				],
			},
			"circle-opacity": 0,
			"circle-stroke-color": "#1f3d2b",
			"circle-stroke-width": STRICH,
		},
	},
	{
		id: "trees-faellliste",
		paint: {
			"circle-pitch-alignment": "map",
			"circle-radius": {
				base: 1.75,
				stops: [
					[11, 3],
					[22, 110],
				],
			},
			"circle-color": FAELLLISTE_FARBE,
			"circle-stroke-color": "#fbf8f1",
			"circle-stroke-width": {
				base: 1.75,
				stops: [
					[13, 0],
					[18, 1.5],
				],
			},
		},
	},
	{
		id: "trees-treffer",
		paint: {
			"circle-pitch-alignment": "map",
			"circle-radius": {
				base: 1.75,
				stops: [
					[11, 6],
					[16, 9],
					[22, 110],
				],
			},
			"circle-opacity": 0,
			"circle-stroke-color": TREFFER_FARBE,
			"circle-stroke-width": 2.5,
		},
	},
] as const;

type EbenenId = (typeof EBENEN)[number]["id"];

function ebenenAnlegen(map: MapboxMap): void {
	for (const e of EBENEN) {
		if (!map.getLayer(e.id)) {
			map.addLayer({
				id: e.id,
				type: "circle",
				source: "trees",
				filter: ["==", ["get", "id"], ""],
				paint: e.paint as CircleLayerSpecification["paint"],
			});
		}
	}
}

function ausdrucke(
	filter: BaumFilter,
	kontext: FilterKontext,
): { baeume: Expression | null } & Record<EbenenId, Expression> {
	const baeume = kartenAusdruck(filter, kontext);
	const mit = (e: Expression): Expression => (baeume ? ["all", e, baeume] : e);
	const weg: Expression = ["==", ["get", "status"], "verschwunden"];
	const steht: Expression = ["!=", ["get", "status"], "verschwunden"];
	return {
		baeume,
		"trees-ehemalig": mit(weg),
		"trees-ersatz": mit(["all", steht, ["==", ["get", "ersatz"], true]]),
		"trees-faellliste": mit([
			"all",
			steht,
			["in", ["get", "id"], ["literal", [...kontext.aufFaellliste]]],
		]),
		// Ohne Filter keine Ringe, sonst ein Ring um jeden Treffer.
		"trees-treffer": baeume ?? ["==", ["get", "id"], ""],
	};
}

/** Blendet auf der Karte alle Bäume aus, die nicht zum Filter passen, färbt Bäume nach Status und hält den URL-Hash aktuell. */
export function useBaumFilterKarte(): void {
	const map = useMapStore((s) => s.map);
	const isMapLoaded = useMapStore((s) => s.isMapLoaded);
	const filter = useBaumFilterStore((s) => s.filter);
	const kontext = useBaumFilterStore((s) => s.kontext);
	const ladeKontext = useBaumFilterStore((s) => s.ladeKontext);
	const hashSchreiben = useBaumFilterStore((s) => s.hashSchreiben);
	const pathname = useUrlState((s) => s.url.pathname);
	const baeume = useBaumFilterStore((s) => s.baeume);
	const ladeBaeume = useBaumFilterStore((s) => s.ladeBaeume);
	const letzterRahmen = useRef<string | null>(null);

	useEffect(() => {
		if (!map || !isMapLoaded) {
			return undefined;
		}
		const anwenden = () => {
			if (!map.getLayer("trees")) {
				return false;
			}
			ebenenAnlegen(map);
			const a = ausdrucke(filter, kontext);
			map.setFilter("trees", a.baeume);
			for (const e of EBENEN) {
				map.setFilter(e.id, a[e.id]);
			}
			return true;
		};
		if (anwenden()) {
			return undefined;
		}
		// Die Baumebene kann nach isMapLoaded noch fehlen (z. B. im StrictMode).
		const nochmal = () => {
			if (anwenden()) {
				map.off("styledata", nochmal);
			}
		};
		map.on("styledata", nochmal);
		return () => {
			map.off("styledata", nochmal);
		};
	}, [map, isMapLoaded, filter, kontext]);

	// Nach einer Filteränderung an die Treffer heranzoomen, damit kleine Punkte nicht verloren gehen.
	const aktiv = kartenAusdruck(filter, kontext) !== null;
	useEffect(() => {
		if (aktiv && !baeume) {
			ladeBaeume();
		}
	}, [aktiv, baeume, ladeBaeume]);

	useEffect(() => {
		if (!map || !isMapLoaded || !baeume || !aktiv) {
			letzterRahmen.current = null;
			return undefined;
		}
		const t = window.setTimeout(() => {
			if (useTreeStore.getState().selectedTreeId) {
				return;
			}
			const treffer = trefferRahmen(baeume, filter, kontext);
			if (!treffer || treffer.anzahl > HERANZOOMEN_BIS) {
				return;
			}
			const schluessel = JSON.stringify(treffer);
			if (schluessel === letzterRahmen.current) {
				return;
			}
			letzterRahmen.current = schluessel;
			map.fitBounds(treffer.rahmen, {
				padding: { top: 140, bottom: 80, left: 60, right: 60 },
				maxZoom: 17,
				duration: 1000,
			});
		}, 700);
		return () => window.clearTimeout(t);
	}, [map, isMapLoaded, baeume, aktiv, filter, kontext]);

	// Beiträge und Fälllisten sind live; beim Start und beim Einschalten der Schalter neu laden.
	useEffect(() => {
		ladeKontext();
	}, [filter.beitraege, filter.faellliste, ladeKontext]);

	useEffect(() => {
		if (pathname === "/map") {
			hashSchreiben();
		}
	}, [pathname, hashSchreiben]);
}
