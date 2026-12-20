import React from "react";
import { LanguageToggle } from "../components/router/languageToggle";
import { useInfoText } from "./info-text";

const LINK = /\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g;

/** Absatz mit Links im Format [Text](https://…); alles andere bleibt Text. */
export const Absatz: React.FC<{ text: string }> = ({ text }) => {
	const teile: React.ReactNode[] = [];
	let rest = 0;
	for (const m of text.matchAll(LINK)) {
		const start = m.index ?? 0;
		teile.push(text.slice(rest, start));
		teile.push(
			<a
				key={start}
				href={m[2]}
				target="_blank"
				rel="noopener noreferrer"
				className="text-bb-gruen underline decoration-bb-linie-dunkel underline-offset-2 hover:text-bb-rost"
			>
				{m[1]}
			</a>,
		);
		rest = start + m[0].length;
	}
	teile.push(text.slice(rest));
	return <p className="leading-relaxed">{teile}</p>;
};

export const InfoSeite: React.FC = () => {
	const t = useInfoText();
	return (
		<main className="flex-1 overflow-y-auto bg-bb-papier">
			<article className="mx-auto flex max-w-2xl flex-col gap-8 px-5 py-10 text-bb-tinte lg:py-16">
				<header className="flex flex-col gap-3 border-b-2 border-bb-gruen pb-6">
					<div className="flex items-center justify-between">
						<p className="text-xs uppercase tracking-[0.2em] text-bb-grau">
							{t.kopfzeile}
						</p>
						<div className="lg:hidden">
							<LanguageToggle />
						</div>
					</div>
					<h1 className="font-serif text-4xl font-semibold text-bb-gruen lg:text-5xl">
						{t.titel}
					</h1>
					<p className="font-serif text-lg italic text-bb-grau">
						{t.untertitel}
					</p>
				</header>
				{t.abschnitte.map((a) => (
					<section key={a.titel} className="flex flex-col gap-3">
						<h2 className="font-serif text-2xl font-semibold text-bb-gruen">
							{a.titel}
						</h2>
						{a.absaetze.map((p, i) => (
							<Absatz key={i} text={p} />
						))}
					</section>
				))}
			</article>
		</main>
	);
};
