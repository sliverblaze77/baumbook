import { create } from "zustand";
import { useUrlState } from "../../components/router/store";
import { DATEN_URL, faelllisteLaden } from "../daten";
import { baeumeMitNachrichten } from "../nachrichten-api";
import { zuordnungGilt } from "../faellliste/faellliste-logik";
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
	import.meta.env.VITE_TREES_GEOJSON_URL ?? `${DATEN_URL}/karte.geojson`;

interface BaumFilterState {
	filter: BaumFilter;
	baeume: BaumMerkmale[] | null;
	kontext: FilterKontext;
	ladeBaeume: () => Promise<void>;
	/** Lädt Bäume mit Nachrichten (Dienst) und Fälllisten-Zuordnungen (Dateien). */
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
		const ids = async (
			laden: () => Promise<(number | null)[]>,
		): Promise<Set<string> | null> => {
			try {
				return new Set(
					(await laden()).filter((x) => x !== null).map((x) => String(x)),
				);
			} catch {
				return null;
			}
		};
		const [mitBeitraegen, aufFaellliste] = await Promise.all([
			ids(baeumeMitNachrichten),
			ids(async () =>
				(await faelllisteLaden())
					.filter((z) => zuordnungGilt(z.qualitaet))
					.map((z) => z.baumid),
			),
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
			.then(
				(fc: {
					features: {
						properties: BaumMerkmale;
						geometry: { coordinates: [number, number] };
					}[];
				}) => {
					set({
						baeume: fc.features.map((f) => ({
							...f.properties,
							lng: f.geometry.coordinates[0],
							lat: f.geometry.coordinates[1],
						})),
					});
				},
			)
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
