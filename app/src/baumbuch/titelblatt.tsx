import React from "react";
import { useSplashStore } from "../components/splash/splash-store";
import { LanguageToggle } from "../components/router/languageToggle";
import { useTitelblattText } from "./titelblatt-text";

/** Begrüßung im Herbarium-Stil, ersetzt den Splash von Gieß den Kiez. */
export const Titelblatt: React.FC = () => {
	const { hideSplashScreen } = useSplashStore();
	const t = useTitelblattText();

	return (
		<div className="pointer-events-auto absolute inset-0 z-10 flex items-center justify-center bg-[#1f2a20]/30 p-0 sm:p-6">
			<section
				role="dialog"
				aria-modal="true"
				aria-labelledby="titelblatt-titel"
				className="max-h-svh w-full max-w-[880px] overflow-y-auto border border-bb-linie-dunkel bg-bb-papier px-6 py-8 font-sans text-bb-tinte shadow-[8px_8px_0_#e4d9c3] sm:px-12 sm:py-10"
			>
				<div className="flex items-start justify-between gap-4">
					<p className="text-xs uppercase tracking-[0.14em] text-bb-grau">
						{t.kopfzeile}
					</p>
					<LanguageToggle />
				</div>
				<h1
					id="titelblatt-titel"
					className="mt-2 font-serif text-5xl font-semibold leading-none text-bb-gruen sm:text-6xl"
				>
					{t.titel}
				</h1>
				<p className="mt-3 font-serif text-xl italic text-[#4a5a46]">
					{t.untertitel}
				</p>
				<hr className="my-6 border-t-2 border-bb-gruen" />
				<div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
					{t.abschnitte.map((a) => (
						<div key={a.titel}>
							<h2 className="font-serif text-lg font-semibold text-bb-gruen">
								{a.titel}
							</h2>
							<p className="mt-1 text-sm leading-relaxed">{a.text}</p>
						</div>
					))}
				</div>
				<button
					type="button"
					onClick={hideSplashScreen}
					className="mt-8 h-12 bg-bb-gruen px-6 font-semibold text-bb-blatt hover:bg-[#15291d]"
				>
					{t.aufschlagen}
				</button>
				<p className="mt-8 text-xs leading-relaxed text-bb-grau">
					{t.fusszeile}
				</p>
			</section>
		</div>
	);
};
