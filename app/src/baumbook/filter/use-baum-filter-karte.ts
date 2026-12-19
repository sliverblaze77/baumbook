import { useEffect } from "react";
import { useMapStore } from "../../components/map/map-store";
import { useUrlState } from "../../components/router/store";
import { useBaumFilterStore } from "./filter-store";
import { kartenAusdruck } from "./filter-logik";

/** Blendet auf der Karte alle Bäume aus, die nicht zum Filter passen, und hält den URL-Hash aktuell. */
export function useBaumFilterKarte(): void {
	const map = useMapStore((s) => s.map);
	const isMapLoaded = useMapStore((s) => s.isMapLoaded);
	const filter = useBaumFilterStore((s) => s.filter);
	const kontext = useBaumFilterStore((s) => s.kontext);
	const ladeBeitraege = useBaumFilterStore((s) => s.ladeBeitraege);
	const hashSchreiben = useBaumFilterStore((s) => s.hashSchreiben);
	const pathname = useUrlState((s) => s.url.pathname);

	useEffect(() => {
		if (!map || !isMapLoaded) {
			return undefined;
		}
		const anwenden = () => {
			if (map.getLayer("trees")) {
				map.setFilter("trees", kartenAusdruck(filter, kontext));
				return true;
			}
			return false;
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

	// Beiträge sind live; neu laden, wenn der Schalter eingeschaltet wird.
	useEffect(() => {
		if (filter.beitraege) {
			ladeBeitraege();
		}
	}, [filter.beitraege, ladeBeitraege]);

	useEffect(() => {
		if (pathname === "/map") {
			hashSchreiben();
		}
	}, [pathname, hashSchreiben]);
}
