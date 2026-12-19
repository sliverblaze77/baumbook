import { useEffect } from "react";
import type { Expression, Map as MapboxMap } from "mapbox-gl";
import { useMapStore } from "../../components/map/map-store";
import { useUrlState } from "../../components/router/store";
import { useBaumFilterStore } from "./filter-store";
import { FilterKontext, kartenAusdruck, BaumFilter } from "./filter-logik";

/** Farbe für Bäume auf einer Fällliste (Konzept: orange) */
export const FAELLLISTE_FARBE = "#d9741f";
const FAELLLISTE_EBENE = "trees-faellliste";

/** Legt orange Punkte für Bäume auf einer Fällliste über die Baumebene. */
function faelllisteEbene(map: MapboxMap): void {
	if (map.getLayer(FAELLLISTE_EBENE)) {
		return;
	}
	map.addLayer({
		id: FAELLLISTE_EBENE,
		type: "circle",
		source: "trees",
		filter: ["in", ["get", "id"], ["literal", []]],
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
	});
}

function ausdrucke(
	filter: BaumFilter,
	kontext: FilterKontext,
): { baeume: Expression | null; faellliste: Expression } {
	const baeume = kartenAusdruck(filter, kontext);
	const aufListe: Expression = [
		"in",
		["get", "id"],
		["literal", [...kontext.aufFaellliste]],
	];
	return {
		baeume,
		faellliste: baeume ? ["all", aufListe, baeume] : aufListe,
	};
}

/** Blendet auf der Karte alle Bäume aus, die nicht zum Filter passen, färbt Fälllisten-Bäume orange und hält den URL-Hash aktuell. */
export function useBaumFilterKarte(): void {
	const map = useMapStore((s) => s.map);
	const isMapLoaded = useMapStore((s) => s.isMapLoaded);
	const filter = useBaumFilterStore((s) => s.filter);
	const kontext = useBaumFilterStore((s) => s.kontext);
	const ladeKontext = useBaumFilterStore((s) => s.ladeKontext);
	const hashSchreiben = useBaumFilterStore((s) => s.hashSchreiben);
	const pathname = useUrlState((s) => s.url.pathname);

	useEffect(() => {
		if (!map || !isMapLoaded) {
			return undefined;
		}
		const anwenden = () => {
			if (!map.getLayer("trees")) {
				return false;
			}
			faelllisteEbene(map);
			const a = ausdrucke(filter, kontext);
			map.setFilter("trees", a.baeume);
			map.setFilter(FAELLLISTE_EBENE, a.faellliste);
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
