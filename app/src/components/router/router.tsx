/* eslint-disable complexity */
import React, { useEffect } from "react";
import { useFilterStore } from "../filter/filter-store";
import { LocationSearch } from "../location-search/location-search";
import { Navbar } from "../navbar/navbar";
import { PageNotFound } from "../page-not-found/page-not-found";
import { useLocationEventListener } from "./hooks/use-location-event-listener";
import { useUrlState } from "./store";
import { useMapStore } from "../map/map-store";
import { useSplashStore } from "../splash/splash-store";
import { Legend } from "../legend/legend";
// Baumbuch: Baumblatt im Herbarium-Stil und teilbare Adresse /baum/<baumnummer>
import { BaumBlatt } from "../../baumbuch/baum-blatt";
import { BaumAdresse } from "../../baumbuch/baum-adresse";
import { baumnummerAusPfad } from "../../baumbuch/format";
import { Titelblatt } from "../../baumbuch/titelblatt";
// Baumbuch: Filter nach Gattung, Art, Maßen und Status (F2), Moderation (F14)
import { BaumFilter } from "../../baumbuch/filter/baum-filter";
import { useBaumFilterKarte } from "../../baumbuch/filter/use-baum-filter-karte";
import { Moderation } from "../../baumbuch/moderation/moderation";
import { InfoSeite } from "../../baumbuch/info-seite";
import { FaelllisteSeite } from "../../baumbuch/faellliste/faellliste-seite";
import { MethodikSeite } from "../../baumbuch/methodik/methodik-seite";

const isBannerVisible =
	import.meta.env.VITE_IS_TEMPORARY_BANNER_VISIBLE === "true";

export const Router: React.FC = () => {
	const url = useUrlState((state) => state.url);
	const setPathname = useUrlState((state) => state.setPathname);
	const treeId = url.searchParams.get("treeId");
	useLocationEventListener();
	useBaumFilterKarte(); // Baumbuch

	const { isMapLoaded } = useMapStore();

	const { isFilterViewVisible, recoverUrlParams, recoverLanguageParams } =
		useFilterStore();
	const { isSplashScreenVisible } = useSplashStore();

	useEffect(() => {
		if (url.pathname === "/map") {
			recoverUrlParams();
		}
		recoverLanguageParams();
	}, [url.pathname]);

	switch (url.pathname) {
		case "/":
			setPathname("/map", { hasSameSearchParams: true, hasSameHash: true });
			return <></>;

		case "/map":
			return (
				<div
					className={`flex h-svh w-screen flex-col-reverse justify-between lg:flex-row ${
						treeId && "bg-white"
					} lg:bg-transparent ${
						isSplashScreenVisible() && "backdrop-brightness-90"
					}`}
				>
					<div
						className={`${
							isFilterViewVisible && "bg-white rounded-t-lg sm:bg-transparent"
						}`}
					>
						<div
							className={
								treeId ? "hidden" : "block sm:hidden max-h-[calc(100svh-150px)]"
							}
						>
							{isFilterViewVisible && <BaumFilter />}
						</div>
						<Navbar />
					</div>

					{!isSplashScreenVisible() && isMapLoaded && (
						<div
							className={`flex w-full flex-row justify-center ${isBannerVisible ? "mt-28 sm:mt-20 xl:mt-12" : "mt-3"}`}
						>
							<div
								className={`${
									treeId ? "w-[100%] sm:w-[400px]" : "w-[100%] sm:w-[500px]"
								} flex flex-col gap-4`}
							>
								<div className={`${treeId && "hidden lg:flex"}`}>
									<LocationSearch />
								</div>

								<div
									className={`${treeId ? "hidden lg:flex" : "hidden sm:flex"}`}
								>
									{isFilterViewVisible && <BaumFilter />}
								</div>
							</div>
						</div>
					)}
					{/* Baumbuch: auf dem Handy verdeckt die Legende sonst das Baumblatt. „contents“, damit die Hülle kein eigenes Flex-Element ist (sonst rutscht die Suche in die Mitte) */}
					<div className={treeId ? "hidden lg:contents" : "contents"}>
						<Legend />
					</div>
					{treeId && isMapLoaded && <BaumBlatt />}
					{isSplashScreenVisible() && <Titelblatt />}
				</div>
			);
		// Baumbuch: Anmeldung, Profil und Statistik von Gieß den Kiez entfallen
		case "/methodik":
			return (
				<div className="flex h-dvh w-screen flex-col-reverse bg-bb-papier lg:flex-row">
					<Navbar />
					<MethodikSeite />
				</div>
			);
		case "/about":
			return (
				// Baumbuch: eigene Info-Seite im Herbarium-Stil
				<div className="flex h-dvh w-screen flex-col-reverse bg-bb-papier lg:flex-row">
					<Navbar />
					<InfoSeite />
				</div>
			);
		// Baumbuch: Fällliste und Bilanz (M4)
		case "/faellliste":
			return (
				<div className="pointer-events-auto flex h-dvh w-screen flex-col-reverse bg-bb-papier lg:flex-row">
					<Navbar />
					<FaelllisteSeite />
				</div>
			);
		// Baumbuch: Warteschlange für die Moderation
		case "/moderation":
			return (
				<div className="pointer-events-auto flex h-dvh w-screen flex-col-reverse bg-bb-papier lg:flex-row">
					<Navbar />
					<Moderation />
				</div>
			);
		default: {
			const baumnummer = baumnummerAusPfad(url.pathname);
			if (baumnummer) {
				return <BaumAdresse baumnummer={baumnummer} />;
			}
			return (
				<div className="flex h-dvh w-screen flex-col-reverse bg-white lg:flex-row">
					<Navbar />
					<PageNotFound />
				</div>
			);
		}
	}
};
