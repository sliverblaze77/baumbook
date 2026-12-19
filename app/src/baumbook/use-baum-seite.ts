import { useEffect, useState } from "react";
import { supabaseClient } from "../auth/supabase-client";
import { BaumSeite } from "./types";

type Zustand =
	| { phase: "laedt" }
	| { phase: "fertig"; baum: BaumSeite }
	| { phase: "fehlt" }
	| { phase: "fehler"; fehler: unknown };

/** Lädt ein Baumblatt über die Ansicht tree_page, per baumid (Karte) oder Baumnummer (/baum/…). */
export function useBaumSeite(schluessel: {
	baumid?: string;
	baumnummer?: string;
}): Zustand {
	const [zustand, setZustand] = useState<Zustand>({ phase: "laedt" });
	const { baumid, baumnummer } = schluessel;

	useEffect(() => {
		const abort = new AbortController();
		setZustand({ phase: "laedt" });

		let query = supabaseClient.from("tree_page").select("*").limit(1);
		if (baumid) {
			query = query.eq("baumid", baumid);
		} else if (baumnummer) {
			query = query.eq("baumnummer", baumnummer);
		} else {
			setZustand({ phase: "fehlt" });
			return () => abort.abort();
		}

		query.abortSignal(abort.signal).then(({ data, error }) => {
			if (abort.signal.aborted) {
				return;
			}
			if (error) {
				setZustand({ phase: "fehler", fehler: error });
			} else if (!data || data.length === 0) {
				setZustand({ phase: "fehlt" });
			} else {
				setZustand({ phase: "fertig", baum: data[0] as BaumSeite });
			}
		});

		return () => abort.abort();
	}, [baumid, baumnummer]);

	return zustand;
}
