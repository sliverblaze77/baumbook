/* eslint-disable complexity */
import React, { useEffect } from "react";
import { useFilterStore } from "../filter/filter-store";
import { LocationSearch } from "../location-search/location-search";
import { Navbar } from "../navbar/navbar";
import { PageNotFound } from "../page-not-found/page-not-found";
import { Profile } from "../profile/profile";
import { PasswordReset } from "../profile/profile-logged-in/password-reset";
import { useLocationEventListener } from "./hooks/use-location-event-listener";
import { useUrlState } from "./store";
import { useMapStore } from "../map/map-store";
import { useSplashStore } from "../splash/splash-store";
import { Legend } from "../legend/legend";
import { Stats } from "../stats/stats";
// Baumbook: Baumblatt im Herbarium-Stil und teilbare Adresse /baum/<baumnummer>
import { BaumBlatt } from "../../baumbook/baum-blatt";
import { BaumAdresse } from "../../baumbook/baum-adresse";
import { baumnummerAusPfad } from "../../baumbook/format";
import { Titelblatt } from "../../baumbook/titelblatt";
// Baumbook: Filter nach Gattung, Art, Maßen und Status (F2), Moderation (F14)
import { BaumFilter } from "../../baumbook/filter/baum-filter";
import { useBaumFilterKarte } from "../../baumbook/filter/use-baum-filter-karte";
import { Moderation } from "../../baumbook/moderation/moderation";
import { InfoSeite } from "../../baumbook/info-seite";
import { FaelllisteSeite } from "../../baumbook/faellliste/faellliste-seite";

const isBannerVisible =
	import.meta.env.VITE_IS_TEMPORARY_BANNER_VISIBLE === "true";

export const Router: React.FC = () => {
	const url = useUrlState((state) => state.url);
	const setPathname = useUrlState((state) => state.setPathname);
	const treeId = url.searchParams.get("treeId");
	useLocationEventListener();
	useBaumFilterKarte(); // Baumbook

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
					{/* Baumbook: auf dem Handy verdeckt die Legende sonst das Baumblatt */}
					<div className={treeId ? "hidden lg:block" : ""}>
						<Legend />
					</div>
					{treeId && isMapLoaded && <BaumBlatt />}
					{isSplashScreenVisible() && <Titelblatt />}
				</div>
			);
		case "/profile/reset-password":
			return (
				<div className="pointer-events-auto flex h-dvh w-screen flex-col-reverse justify-between bg-white lg:flex-row">
					<Navbar />
					<PasswordReset />
				</div>
			);
		case "/profile":
			return (
				<div className="pointer-events-auto flex h-dvh w-screen flex-col-reverse justify-between bg-white lg:flex-row">
					<Navbar />
					<Profile />
				</div>
			);
		case "/about":
			return (
				// Baumbook: eigene Info-Seite im Herbarium-Stil
				<div className="flex h-dvh w-screen flex-col-reverse bg-bb-papier lg:flex-row">
					<Navbar />
					<InfoSeite />
				</div>
			);
		// Baumbook: Fällliste und Bilanz (M4)
		case "/faellliste":
			return (
				<div className="pointer-events-auto flex h-dvh w-screen flex-col-reverse bg-bb-papier lg:flex-row">
					<Navbar />
					<FaelllisteSeite />
				</div>
			);
		// Baumbook: Warteschlange für die Moderation
		case "/moderation":
			return (
				<div className="pointer-events-auto flex h-dvh w-screen flex-col-reverse bg-bb-papier lg:flex-row">
					<Navbar />
					<Moderation />
				</div>
			);
		case "/stats":
			return (
				<div className="flex h-dvh w-screen flex-col-reverse bg-white lg:flex-row">
					<Navbar />
					<Stats />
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
