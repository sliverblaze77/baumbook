import React, { useEffect, useState } from "react";
import { LanguageToggle } from "../../components/router/languageToggle";
import { useI18nStore } from "../../i18n/i18n-store";
import { DATEN_URL, Stand, standLaden } from "../daten";
import { formatStichtag } from "../format";
import { useMethodikText } from "./methodik-text";

const h2 = "font-serif text-2xl font-semibold text-bb-gruen";
const link =
	"text-bb-gruen underline decoration-bb-linie-dunkel underline-offset-2 hover:text-bb-rost";

const Pruefsumme: React.FC<{ wert: string }> = ({ wert }) => (
	<code className="break-all text-xs text-bb-grau">{wert}</code>
);

/** „So rechnen wir“: Quellen, Regeln, händische Entscheidungen, Downloads. */
export const MethodikSeite: React.FC = () => {
	const t = useMethodikText();
	const sprache = useI18nStore((s) => s.language);
	const zahl = (n: number) =>
		new Intl.NumberFormat(sprache === "en" ? "en-GB" : "de-DE").format(n);
	const [stand, setStand] = useState<Stand | null>(null);

	useEffect(() => {
		standLaden().then(setStand, () => setStand(null));
	}, []);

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

				<section className="flex flex-col gap-3">
					<h2 className={h2}>{t.grundsatzTitel}</h2>
					{t.grundsatz.map((p) => (
						<p key={p} className="leading-relaxed">
							{p}
						</p>
					))}
				</section>

				{!stand && <p className="font-serif italic text-bb-grau">{t.laden}</p>}

				{stand && (
					<section
						className="flex flex-col gap-3"
						data-testid="methodik-quellen"
					>
						<h2 className={h2}>{t.quellenTitel}</h2>
						<h3 className="font-serif text-lg font-semibold">{t.kataster}</h3>
						<ul className="flex flex-col gap-2">
							{stand.staende.map((s) => (
								<li
									key={`${s.stichtag}-${s.stadtteil}`}
									className="flex flex-col"
								>
									<span>
										{formatStichtag(s.stichtag, sprache)} ·{" "}
										{t.baeume(zahl(s.anzahl))}
										{s.stadtteil && ` · ${t.stadtteil(s.stadtteil)}`} ·{" "}
										<a
											href={s.quelle_url}
											className={link}
											rel="noopener noreferrer"
										>
											{t.quelle}
										</a>
									</span>
									<Pruefsumme wert={`${t.pruefsumme} ${s.sha256}`} />
								</li>
							))}
						</ul>
						<h3 className="font-serif text-lg font-semibold">
							{t.faelllisten}
						</h3>
						<ul className="flex flex-col gap-2">
							{stand.faelllisten.map((l) => (
								<li key={l.titel} className="flex flex-col">
									<span>
										{l.titel} ·{" "}
										<a
											href={l.quelle_url}
											className={link}
											rel="noopener noreferrer"
										>
											{t.quelle}
										</a>
									</span>
									<Pruefsumme wert={`${t.pruefsumme} ${l.sha256}`} />
								</li>
							))}
						</ul>
					</section>
				)}

				{stand && (
					<section className="flex flex-col gap-4">
						<h2 className={h2}>{t.regelnTitel}</h2>
						{t.regeln(stand.regeln).map((r) => (
							<div key={r.titel} className="flex flex-col gap-1">
								<h3 className="font-serif text-lg font-semibold">{r.titel}</h3>
								<p className="leading-relaxed">{r.text}</p>
							</div>
						))}
					</section>
				)}

				{stand && (
					<section className="flex flex-col gap-3">
						<h2 className={h2}>{t.handTitel}</h2>
						<p className="leading-relaxed">
							{t.hand(stand.manuelle_zuordnungen)}
						</p>
					</section>
				)}

				{stand && (
					<section className="flex flex-col gap-3">
						<h2 className={h2}>{t.vergleicheTitel}</h2>
						{stand.vergleiche.length === 0 ? (
							<p className="leading-relaxed">{t.keinVergleich}</p>
						) : (
							<div className="overflow-x-auto">
								<table className="w-full text-sm">
									<thead className="border-b border-bb-linie-dunkel text-left text-bb-grau">
										<tr>
											<th className="py-2 pr-3 font-normal">
												{t.spalten.stand}
											</th>
											<th className="py-2 pl-3 text-right font-normal">
												{t.spalten.verschwunden}
											</th>
											<th className="py-2 pl-3 text-right font-normal">
												{t.spalten.neu}
											</th>
											<th className="py-2 pl-3 text-right font-normal">
												{t.spalten.ersatz}
											</th>
											<th className="py-2 pl-3 text-right font-normal">
												{t.spalten.art}
											</th>
											<th className="py-2 pl-3 text-right font-normal">
												{t.spalten.verschoben}
											</th>
										</tr>
									</thead>
									<tbody className="divide-y divide-bb-linie tabular-nums">
										{stand.vergleiche.map((v) => (
											<tr key={v.stichtag}>
												<td className="py-2 pr-3">
													{formatStichtag(v.stichtag, sprache)}
													{v.stadtteil && ` · ${t.stadtteil(v.stadtteil)}`}
												</td>
												<td className="py-2 pl-3 text-right">
													{zahl(v.verschwunden)}
												</td>
												<td className="py-2 pl-3 text-right">{zahl(v.neu)}</td>
												<td className="py-2 pl-3 text-right">
													{zahl(v.ersatz_erkannt)}
												</td>
												<td className="py-2 pl-3 text-right">
													{zahl(v.art_geaendert)}
												</td>
												<td className="py-2 pl-3 text-right">
													{zahl(v.verschoben)}
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						)}
					</section>
				)}

				<section className="flex flex-col gap-3">
					<h2 className={h2}>{t.downloadsTitel}</h2>
					<ul className="flex flex-col gap-1">
						{t.downloads.map((d) => (
							<li key={d.datei}>
								<a href={`${DATEN_URL}/${d.datei}`} download className={link}>
									{d.datei}
								</a>{" "}
								<span className="text-bb-grau">· {d.text}</span>
							</li>
						))}
					</ul>
				</section>

				<section className="flex flex-col gap-3">
					<h2 className={h2}>{t.nachrechnenTitel}</h2>
					<p className="leading-relaxed">{t.nachrechnen}</p>
				</section>
			</article>
		</main>
	);
};
