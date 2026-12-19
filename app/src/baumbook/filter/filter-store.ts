import { create } from "zustand";
import { useUrlState } from "../../components/router/store";
import {
	BaumFilter,
	BaumMerkmale,
	Bereich,
	filterZuHash,
	hashZuFilter,
	leererFilter,
} from "./filter-logik";

export const BAEUME_URL: string =
	import.meta.env.VITE_TREES_GEOJSON_URL ?? "/data/trees.geojson";

interface BaumFilterState {
	filter: BaumFilter;
	baeume: BaumMerkmale[] | null;
	ladeBaeume: () => Promise<void>;
	umschalten: (feld: "gattungen" | "arten" | "status", wert: string) => void;
	setBereich: (
		feld: "stammumfang" | "pflanzjahr" | "krone",
		b: Bereich,
	) => void;
	zuruecksetzen: () => void;
	hashSchreiben: () => void;
}

let ladevorgang: Promise<void> | null = null;

/** Schreibt den Filter in den URL-Hash, ohne einen Verlaufseintrag anzulegen. */
function hashSetzen(filter: BaumFilter): void {
	const url = new URL(useUrlState.getState().url);
	const hash = filterZuHash(filter);
	if (url.hash === hash) {
		return;
	}
	url.hash = hash;
	useUrlState.setState({ url });
	window.history.replaceState(window.history.state, "", url);
}

export const useBaumFilterStore = create<BaumFilterState>()((set, get) => ({
	filter: hashZuFilter(window.location.hash),
	baeume: null,

	ladeBaeume: () => {
		ladevorgang ??= fetch(BAEUME_URL)
			.then((r) => r.json())
			.then((fc: { features: { properties: BaumMerkmale }[] }) => {
				set({ baeume: fc.features.map((f) => f.properties) });
			})
			.catch((err: unknown) => {
				ladevorgang = null;
				console.error(err);
			});
		return ladevorgang;
	},

	umschalten: (feld, wert) => {
		const alt = get().filter[feld];
		const neu = alt.includes(wert)
			? alt.filter((w) => w !== wert)
			: [...alt, wert];
		const filter = { ...get().filter, [feld]: neu };
		set({ filter });
		hashSetzen(filter);
	},

	setBereich: (feld, b) => {
		const filter = { ...get().filter, [feld]: b };
		set({ filter });
		hashSetzen(filter);
	},

	zuruecksetzen: () => {
		const filter = leererFilter();
		set({ filter });
		hashSetzen(filter);
	},

	hashSchreiben: () => hashSetzen(get().filter),
}));
