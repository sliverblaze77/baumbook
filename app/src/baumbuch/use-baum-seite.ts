import { useEffect, useState } from "react";
import { Blatt, NichtGefunden, baumidZuNummer, blattLaden } from "./daten";

type Zustand =
	| { phase: "laedt" }
	| { phase: "fertig"; baum: Blatt }
	| { phase: "fehlt" }
	| { phase: "fehler"; fehler: unknown };

/** Lädt ein Baumblatt aus den erzeugten Dateien, per baumid (Karte) oder Baumnummer (/baum/…). */
export function useBaumSeite(schluessel: {
	baumid?: string;
	baumnummer?: string;
}): Zustand {
	const [zustand, setZustand] = useState<Zustand>({ phase: "laedt" });
	const { baumid, baumnummer } = schluessel;

	useEffect(() => {
		const abort = new AbortController();
		setZustand({ phase: "laedt" });
		if (!baumid && !baumnummer) {
			setZustand({ phase: "fehlt" });
			return () => abort.abort();
		}

		const id = baumid
			? Promise.resolve(baumid)
			: baumidZuNummer(baumnummer ?? "");
		id.then((x) => blattLaden(x))
			.then((baum) => {
				if (!abort.signal.aborted) {
					setZustand({ phase: "fertig", baum });
				}
			})
			.catch((fehler: unknown) => {
				if (abort.signal.aborted) {
					return;
				}
				setZustand(
					fehler instanceof NichtGefunden
						? { phase: "fehlt" }
						: { phase: "fehler", fehler },
				);
			});

		return () => abort.abort();
	}, [baumid, baumnummer]);

	return zustand;
}
