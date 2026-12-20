import React, { useEffect } from "react";
import { useUrlState } from "../components/router/store";
import { useBaumbuchText } from "./i18n";
import { useBaumSeite } from "./use-baum-seite";

/** Teilbare Adresse /baum/<baumnummer> (Konzept, Baumseite): öffnet das Blatt auf der Karte. */
export const BaumAdresse: React.FC<{ baumnummer: string }> = ({
	baumnummer,
}) => {
	const t = useBaumbuchText();
	const zustand = useBaumSeite({ baumnummer });

	useEffect(() => {
		if (zustand.phase !== "fertig") {
			return;
		}
		const { baum } = zustand;
		const ziel = new URLSearchParams({
			treeId: String(baum.baumid ?? ""),
			lat: String(baum.lat),
			lng: String(baum.lng),
			zoom: "18",
		});
		// replaceState statt pushState: „Zurück“ soll nicht wieder hierher führen.
		const url = new URL(`/map?${ziel.toString()}`, window.location.origin);
		window.history.replaceState({}, "", url);
		useUrlState.setState({ url });
	}, [zustand]);

	return (
		<main className="flex h-dvh w-screen items-center justify-center bg-bb-papier p-8 font-serif italic text-bb-grau">
			{zustand.phase === "fehlt" || zustand.phase === "fehler"
				? t.nichtGefunden
				: t.laden}
		</main>
	);
};
