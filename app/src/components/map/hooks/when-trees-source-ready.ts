import * as mapboxgl from "mapbox-gl";

/**
 * Baumbook: Die Baumquelle wird erst im "load"-Ereignis hinzugefügt.
 * Ein Feature-State darf erst danach gesetzt werden, sonst wirft Mapbox
 * "The source 'trees' does not exist in the map's style".
 */
export function whenTreesSourceReady(map: mapboxgl.Map, fn: () => void) {
	if (map.getSource("trees")) {
		fn();
		return;
	}
	const onSourceData = () => {
		if (map.getSource("trees")) {
			map.off("sourcedata", onSourceData);
			fn();
		}
	};
	map.on("sourcedata", onSourceData);
}
