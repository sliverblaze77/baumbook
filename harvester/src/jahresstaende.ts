/**
 * M5: Lebenslauf jedes Baums aus allen gesicherten Jahresständen (Konzept, „Zwei Stände vergleichen“).
 *
 * Reine Funktion ohne Zustand: gleiche Stände ergeben immer dasselbe Ergebnis.
 * Schlüssel ist die baumid, die Baumnummer dient als Gegenprüfung und als Standort.
 *
 *   verschwunden  im alten Stand, nicht im neuen   → status verschwunden, Ereignis kataster_entfernt
 *   neu           im neuen Stand, nicht im alten   → Nachfolger eines verschwundenen Baums am selben
 *                 Standort (gleicher Standort-Schlüssel), sonst im Umkreis von 20 m → ersatz_erkannt
 *   Art geändert                                   → Ereignis art_geaendert
 *   verschoben (> 5 m) und andere Änderungen       → nur neue Version, kein Ereignis
 */
import { meter } from "./faellliste.ts";

export const ERSATZ_UMKREIS_M = 20;
export const VERSCHOBEN_AB_M = 5;

export interface Version {
	baumid: number;
	baumnummer: string | null;
	gattung_deutsch: string | null;
	gattung_latein: string | null;
	art_deutsch: string | null;
	art_latein: string | null;
	pflanzjahr: number | null;
	stammumfang: number | null;
	kronendurchmesser: number | null;
	strasse: string | null;
	hausnummer: string | null;
	stadtteil: string | null;
	bezirk: string | null;
	lng: number;
	lat: number;
}

export interface Stand {
	stichtag: string;
	/** Teilstand (z. B. nur ein Stadtteil): verglichen werden nur Bäume dieses Stadtteils */
	stadtteil?: string | null;
	baeume: Map<number, Version>;
}

export type Ereignis =
	| { typ: "kataster_entfernt"; payload: { stichtag: string; zuletzt_im_stand: string } }
	| {
			typ: "ersatz_erkannt";
			payload: {
				stichtag: string;
				vorgaenger_baumid: number;
				vorgaenger_baumnummer: string | null;
				abstand_m: number;
			};
	  }
	| {
			typ: "art_geaendert";
			payload: {
				stichtag: string;
				alt: { deutsch: string | null; latein: string | null };
				neu: { deutsch: string | null; latein: string | null };
			};
	  };

export interface Jahresstand {
	stichtag: string;
	stammumfang: number | null;
	kronendurchmesser: number | null;
	pflanzjahr: number | null;
}

export interface Lebenslauf {
	baumid: number;
	/** letzte bekannte Version */
	aktuell: Version;
	status: "aktiv" | "verschwunden";
	erstmals_im_stand: string;
	zuletzt_im_stand: string;
	vorgaenger: number | null;
	nachfolger: number | null;
	jahresstaende: Jahresstand[];
	ereignisse: Ereignis[];
}

export interface Vergleich {
	stichtag: string;
	vergleich: string;
	stadtteil: string | null;
	verschwunden: number;
	neu: number;
	ersatz_erkannt: number;
	art_geaendert: number;
	verschoben: number;
}

/** Standort-Schlüssel: Baumnummer ohne laufende Nummer, z. B. H287-136-1 → H287-136 */
export function standortKey(baumnummer: string | null): string | null {
	if (!baumnummer || !/^.+-[^-]+-[0-9]+$/.test(baumnummer)) {
		return null;
	}
	return baumnummer.replace(/-[0-9]+$/, "");
}

// Raster für die Umkreissuche, etwa 55 m × 35 m je Zelle
const ZELLE = 0.0005;
const zelle = (lng: number, lat: number) => `${Math.floor(lng / ZELLE)}:${Math.floor(lat / ZELLE)}`;

class OffeneAltbaeume {
	private nachKey = new Map<string, Set<number>>();
	private nachZelle = new Map<string, Set<number>>();
	private baeume: Map<number, Lebenslauf>;

	constructor(baeume: Map<number, Lebenslauf>) {
		this.baeume = baeume;
		for (const b of baeume.values()) {
			if (b.status === "verschwunden" && b.nachfolger === null) {
				this.hinzu(b);
			}
		}
	}

	hinzu(b: Lebenslauf): void {
		const key = standortKey(b.aktuell.baumnummer);
		if (key) {
			if (!this.nachKey.has(key)) this.nachKey.set(key, new Set());
			this.nachKey.get(key)?.add(b.baumid);
		}
		const z = zelle(b.aktuell.lng, b.aktuell.lat);
		if (!this.nachZelle.has(z)) this.nachZelle.set(z, new Set());
		this.nachZelle.get(z)?.add(b.baumid);
	}

	weg(b: Lebenslauf): void {
		const key = standortKey(b.aktuell.baumnummer);
		if (key) this.nachKey.get(key)?.delete(b.baumid);
		this.nachZelle.get(zelle(b.aktuell.lng, b.aktuell.lat))?.delete(b.baumid);
	}

	/** Bester Vorgänger: erst gleicher Standort, dann der nächste im Umkreis, bei Gleichstand kleinste baumid */
	vorgaenger(neu: Version): { baum: Lebenslauf; abstand: number } | null {
		const key = standortKey(neu.baumnummer);
		const kandidaten = new Map<number, { baum: Lebenslauf; gleich: boolean; abstand: number }>();
		for (const id of key ? (this.nachKey.get(key) ?? []) : []) {
			const b = this.baeume.get(id) as Lebenslauf;
			kandidaten.set(id, { baum: b, gleich: true, abstand: meter(b.aktuell, neu) });
		}
		const zx = Math.floor(neu.lng / ZELLE);
		const zy = Math.floor(neu.lat / ZELLE);
		for (let dx = -1; dx <= 1; dx++) {
			for (let dy = -1; dy <= 1; dy++) {
				for (const id of this.nachZelle.get(`${zx + dx}:${zy + dy}`) ?? []) {
					if (kandidaten.has(id) || id === neu.baumid) continue;
					const b = this.baeume.get(id) as Lebenslauf;
					const abstand = meter(b.aktuell, neu);
					if (abstand <= ERSATZ_UMKREIS_M) kandidaten.set(id, { baum: b, gleich: false, abstand });
				}
			}
		}
		const beste = [...kandidaten.values()].sort(
			(a, b) => Number(b.gleich) - Number(a.gleich) || a.abstand - b.abstand || a.baum.baumid - b.baum.baumid,
		)[0];
		return beste ? { baum: beste.baum, abstand: beste.abstand } : null;
	}
}

function imGebiet(v: Version, stadtteil: string | null | undefined): boolean {
	return !stadtteil || v.stadtteil === stadtteil;
}

function jahresstand(stichtag: string, v: Version): Jahresstand {
	return {
		stichtag,
		stammumfang: v.stammumfang,
		kronendurchmesser: v.kronendurchmesser,
		pflanzjahr: v.pflanzjahr,
	};
}

/** Baut aus allen Ständen (beliebige Reihenfolge) die Lebensläufe und die Vergleiche je Standpaar. */
export function lebenslaeufe(staende: Stand[]): { baeume: Map<number, Lebenslauf>; vergleiche: Vergleich[] } {
	const sortiert = [...staende].sort((a, b) => a.stichtag.localeCompare(b.stichtag));
	const baeume = new Map<number, Lebenslauf>();
	const vergleiche: Vergleich[] = [];
	let vorher: Stand | null = null;

	for (const stand of sortiert) {
		const gebiet = stand.stadtteil ?? null;
		const ergebnis: Vergleich = {
			stichtag: stand.stichtag,
			vergleich: vorher?.stichtag ?? "",
			stadtteil: gebiet,
			verschwunden: 0,
			neu: 0,
			ersatz_erkannt: 0,
			art_geaendert: 0,
			verschoben: 0,
		};

		// Versionen übernehmen
		const neueIds: number[] = [];
		for (const v of stand.baeume.values()) {
			const b = baeume.get(v.baumid);
			if (!b) {
				baeume.set(v.baumid, {
					baumid: v.baumid,
					aktuell: v,
					status: "aktiv",
					erstmals_im_stand: stand.stichtag,
					zuletzt_im_stand: stand.stichtag,
					vorgaenger: null,
					nachfolger: null,
					jahresstaende: [jahresstand(stand.stichtag, v)],
					ereignisse: [],
				});
			} else {
				b.aktuell = v;
				b.status = "aktiv";
				b.zuletzt_im_stand = stand.stichtag;
				b.jahresstaende.push(jahresstand(stand.stichtag, v));
			}
			if (vorher && imGebiet(v, gebiet) && !vorher.baeume.has(v.baumid)) {
				neueIds.push(v.baumid);
			}
		}

		if (vorher) {
			// Verschwunden. Ein Baum, der in einen anderen Stadtteil wandert, steht noch im Stand.
			for (const alt of vorher.baeume.values()) {
				if (!imGebiet(alt, gebiet) || stand.baeume.has(alt.baumid)) continue;
				const b = baeume.get(alt.baumid) as Lebenslauf;
				if (b.status !== "verschwunden") {
					b.status = "verschwunden";
					b.ereignisse.push({
						typ: "kataster_entfernt",
						payload: { stichtag: stand.stichtag, zuletzt_im_stand: vorher.stichtag },
					});
				}
				ergebnis.verschwunden++;
			}

			// Neu: Nachfolger suchen, jeder Vorgänger nur einmal
			const offen = new OffeneAltbaeume(baeume);
			for (const id of neueIds.sort((a, b) => a - b)) {
				ergebnis.neu++;
				const neu = baeume.get(id) as Lebenslauf;
				const treffer = offen.vorgaenger(neu.aktuell);
				if (!treffer) continue;
				neu.vorgaenger = treffer.baum.baumid;
				treffer.baum.nachfolger = neu.baumid;
				offen.weg(treffer.baum);
				neu.ereignisse.push({
					typ: "ersatz_erkannt",
					payload: {
						stichtag: stand.stichtag,
						vorgaenger_baumid: treffer.baum.baumid,
						vorgaenger_baumnummer: treffer.baum.aktuell.baumnummer,
						abstand_m: Math.round(treffer.abstand * 10) / 10,
					},
				});
				ergebnis.ersatz_erkannt++;
			}

			// Art geändert, verschoben
			for (const v of stand.baeume.values()) {
				const alt = vorher.baeume.get(v.baumid);
				if (!alt || !imGebiet(v, gebiet)) continue;
				if ((alt.art_latein ?? "") !== (v.art_latein ?? "")) {
					(baeume.get(v.baumid) as Lebenslauf).ereignisse.push({
						typ: "art_geaendert",
						payload: {
							stichtag: stand.stichtag,
							alt: { deutsch: alt.art_deutsch, latein: alt.art_latein },
							neu: { deutsch: v.art_deutsch, latein: v.art_latein },
						},
					});
					ergebnis.art_geaendert++;
				}
				if (meter(alt, v) > VERSCHOBEN_AB_M) ergebnis.verschoben++;
			}
			vergleiche.push(ergebnis);
		}

		// Ein Teilstand ersetzt den vorigen nur in seinem Gebiet.
		if (vorher && gebiet) {
			const zusammen = new Map([...vorher.baeume].filter(([, v]) => !imGebiet(v, gebiet)));
			for (const [id, v] of stand.baeume) zusammen.set(id, v);
			vorher = { stichtag: stand.stichtag, baeume: zusammen };
		} else {
			vorher = stand;
		}
	}
	return { baeume, vergleiche };
}

interface KatasterFeature {
	geometry: { coordinates: number[] | number[][] };
	properties: Record<string, unknown> & { baumid: number };
}

const text = (x: unknown): string | null => (typeof x === "string" && x !== "" ? x : null);
const zahl = (x: unknown): number | null => (typeof x === "number" && x > 0 ? x : null);

/** Versionen aus einem gesicherten Stand (GeoJSON, MultiPoint oder Point) */
export function versionen(fc: { features: KatasterFeature[] }): Map<number, Version> {
	const m = new Map<number, Version>();
	for (const f of fc.features) {
		const c = f.geometry.coordinates;
		const p = (Array.isArray(c[0]) ? c[0] : c) as number[];
		const q = f.properties;
		const pflanzjahr = zahl(q.pflanzjahr);
		m.set(q.baumid, {
			baumid: q.baumid,
			baumnummer: text(q.baumnummer),
			gattung_deutsch: text(q.gattung_deutsch),
			gattung_latein: text(q.gattung_latein),
			art_deutsch: text(q.art_deutsch),
			art_latein: text(q.art_latein),
			pflanzjahr: pflanzjahr && pflanzjahr >= 1700 ? pflanzjahr : null,
			stammumfang: zahl(q.stammumfang),
			kronendurchmesser: zahl(q.kronendurchmesser),
			strasse: text(q.strasse),
			hausnummer: text(q.hausnummer) === "0" ? null : text(q.hausnummer),
			stadtteil: text(q.stadtteil),
			bezirk: text(q.bezirk),
			lng: Number(p[0].toFixed(7)),
			lat: Number(p[1].toFixed(7)),
		});
	}
	return m;
}
