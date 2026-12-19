import { create } from "zustand";
import { useUrlState } from "../../components/router/store";
import { supabaseClient } from "../../auth/supabase-client";
import {
	BaumFilter,
	BaumMerkmale,
	Bereich,
	FilterKontext,
	LEERER_KONTEXT,
	filterZuHash,
	hashZuFilter,
	leererFilter,
} from "./filter-logik";

export const BAEUME_URL: string =
	import.meta.env.VITE_TREES_GEOJSON_URL ?? "/data/trees.geojson";

interface BaumFilterState {
	filter: BaumFilter;
	baeume: BaumMerkmale[] | null;
	kontext: FilterKontext;
	ladeBaeume: () => Promise<void>;
	/** Lädt Beiträge und Fälllisten-Zuordnungen live aus der Datenbank. */
	ladeKontext: () => Promise<void>;
	setSchalter: (feld: "faellliste" | "beitraege", an: boolean) => void;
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
	kontext: LEERER_KONTEXT,

	ladeKontext: async () => {
		const ids = async (sicht: string): Promise<Set<string> | null> => {
			const { data, error } = await supabaseClient.from(sicht).select("baumid");
			if (error || !data) {
				return null;
			}
			return new Set(data.map((z: { baumid: number }) => String(z.baumid)));
		};
		const [mitBeitraegen, aufFaellliste] = await Promise.all([
			ids("baum_beitraege"),
			ids("baum_faellliste"),
		]);
		const alt = get().kontext;
		set({
			kontext: {
				mitBeitraegen: mitBeitraegen ?? alt.mitBeitraegen,
				aufFaellliste: aufFaellliste ?? alt.aufFaellliste,
			},
		});
	},

	setSchalter: (feld, an) => {
		const filter = { ...get().filter, [feld]: an };
		set({ filter });
		hashSetzen(filter);
	},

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
