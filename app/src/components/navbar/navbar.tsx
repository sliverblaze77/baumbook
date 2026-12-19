import React from "react";
import { useUrlState } from "../router/store";
import { MapIcon } from "../icons/map-icon";
import { UserIcon } from "../icons/user-icon";
import { InfoIcon } from "../icons/info-icon";
import { useI18nStore } from "../../i18n/i18n-store";
import { LanguageToggle } from "../router/languageToggle";
// Baumbook: Moderation sieht einen eigenen Menüpunkt (F14)
import { useIstModeration } from "../../baumbook/moderation/use-ist-moderation";
import { useBaumbookText } from "../../baumbook/i18n";
import { PinIcon } from "../../baumbook/moderation/pin-icon";
// Baumbook: Fällliste und Bilanz (M4)
import { ListeIcon } from "../../baumbook/faellliste/liste-icon";

export const Navbar: React.FC = () => {
	const i18n = useI18nStore().i18n();

	const setPathname = useUrlState((state) => state.setPathname);
	const url = useUrlState((state) => state.url);

	const baumbookText = useBaumbookText();
	const navItems = [
		{ label: i18n.navbar.map, path: "/map", icon: <MapIcon /> },
		{
			label: baumbookText.faellliste.nav,
			path: "/faellliste",
			icon: <ListeIcon />,
		},
		// Baumbook: Statistik von Gieß den Kiez (Gießen in Berlin) ausgeblendet
		{
			label: i18n.navbar.profile.sidebarLabel,
			path: "/profile",
			icon: <UserIcon />,
		},
		{ label: i18n.navbar.info, path: "/about", icon: <InfoIcon /> },
	];
	const istModeration = useIstModeration();
	const moderationText = baumbookText.moderation;
	if (istModeration) {
		navItems.push({
			label: moderationText.nav,
			path: "/moderation",
			icon: <PinIcon />,
		});
	}

	return (
		<nav
			// Baumbook: Herbarium-Stil (Papier, Linie statt Schatten, eckig)
			className={`pointer-events-auto flex h-auto w-full justify-center border-t border-bb-linie-dunkel bg-bb-blatt pt-0
      lg:h-full lg:w-auto lg:flex-col lg:justify-between lg:border-r lg:border-t-0 lg:px-2 lg:pt-10`}
		>
			<div
				className={`
        flex flex-row gap-x-1 gap-y-0 pb-2 pt-1 sm:gap-x-8 md:gap-x-16
        lg:h-auto lg:flex-col lg:gap-x-0 lg:gap-y-8 lg:pt-0`}
			>
				{navItems.map((item) => (
					<a
						key={item.label}
						href={item.path}
						onClick={(e) => {
							e.preventDefault();
							setPathname(item.path);
						}}
						aria-current={
							url.pathname.startsWith(item.path) ? "page" : undefined
						}
						className={`
            flex h-14 w-16 flex-col items-center justify-center gap-0.5 pt-1 text-xs font-medium
            hover:text-bb-rost lg:h-16 lg:w-16 lg:text-sm
            ${
							url.pathname.startsWith(item.path)
								? "border-t-2 border-bb-gruen bg-bb-papier text-bb-gruen lg:border-l-2 lg:border-t-0"
								: "text-bb-tinte"
						}
            `}
					>
						{item.icon}
						{item.label}
					</a>
				))}
			</div>

			<div className="hidden lg:flex justify-center pb-10">
				<LanguageToggle />
			</div>
		</nav>
	);
};
