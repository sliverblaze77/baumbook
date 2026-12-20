import React, { useEffect, useId, useMemo, useState } from "react";
import { useFilterStore } from "../../components/filter/filter-store";
import { useI18nStore } from "../../i18n/i18n-store";
import { useBaumbuchText } from "../i18n";
import { useBaumFilterStore } from "./filter-store";
import {
	Auswahl,
	Bereich,
	GRENZEN,
	anzahlAktiv,
	anzahlTreffer,
	zaehlen,
} from "./filter-logik";

type BereichsFeld = keyof typeof GRENZEN;

const zahl = (n: number, sprache: string) =>
	new Intl.NumberFormat(sprache === "en" ? "en-GB" : "de-DE").format(n);

const Abschnitt: React.FC<{
	titel: string;
	wert?: string;
	children: React.ReactNode;
}> = ({ titel, wert, children }) => (
	<fieldset className="flex flex-col gap-2 border-t border-bb-linie pt-4">
		<legend className="flex w-full items-baseline justify-between float-left">
			<span className="font-serif text-lg font-semibold text-bb-gruen">
				{titel}
			</span>
			{wert && <span className="text-sm text-bb-tinte">{wert}</span>}
		</legend>
		<div className="clear-both flex flex-col gap-2">{children}</div>
	</fieldset>
);

const DAUMEN =
	"[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-solid [&::-webkit-slider-thumb]:border-bb-gruen [&::-webkit-slider-thumb]:bg-bb-blatt " +
	"[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-solid [&::-moz-range-thumb]:border-bb-gruen [&::-moz-range-thumb]:bg-bb-blatt";

const Schieberegler: React.FC<{
	feld: BereichsFeld;
	titel: string;
	einheit: string;
	offen: boolean;
}> = ({ feld, titel, einheit, offen }) => {
	const t = useBaumbuchText().filter;
	const sprache = useI18nStore((s) => s.language);
	const bereich = useBaumFilterStore((s) => s.filter[feld]);
	const setBereich = useBaumFilterStore((s) => s.setBereich);
	const g = GRENZEN[feld];
	const fmt = (n: number) =>
		feld === "pflanzjahr" ? String(n) : zahl(n, sprache);
	const obenOffen = offen && bereich.max === g.max;
	const anzeige = `${fmt(bereich.min)} – ${fmt(bereich.max)}${einheit ? ` ${einheit}` : ""}${
		obenOffen ? ` ${t.undMehr}` : ""
	}`;
	const links = ((bereich.min - g.min) / (g.max - g.min)) * 100;
	const rechts = ((bereich.max - g.min) / (g.max - g.min)) * 100;
	const setzen = (b: Bereich) => setBereich(feld, b);

	return (
		<Abschnitt titel={titel} wert={anzeige}>
			<div className="relative mx-3 h-8">
				<div className="absolute top-1/2 h-1 w-full -translate-y-1/2 bg-bb-linie" />
				<div
					className="absolute top-1/2 h-1 -translate-y-1/2 bg-bb-gruen"
					style={{ left: `${links}%`, width: `${rechts - links}%` }}
				/>
				<input
					type="range"
					aria-label={`${titel} ${t.von}`}
					min={g.min}
					max={g.max}
					step={g.schritt}
					value={bereich.min}
					onChange={(e) =>
						setzen({
							min: Math.min(+e.target.value, bereich.max),
							max: bereich.max,
						})
					}
					className={`pointer-events-none absolute inset-x-[-12px] top-1/2 h-0 w-[calc(100%+24px)] -translate-y-1/2 appearance-none bg-transparent ${DAUMEN}`}
				/>
				<input
					type="range"
					aria-label={`${titel} ${t.bis}`}
					min={g.min}
					max={g.max}
					step={g.schritt}
					value={bereich.max}
					onChange={(e) =>
						setzen({
							min: bereich.min,
							max: Math.max(+e.target.value, bereich.min),
						})
					}
					className={`pointer-events-none absolute inset-x-[-12px] top-1/2 h-0 w-[calc(100%+24px)] -translate-y-1/2 appearance-none bg-transparent ${DAUMEN}`}
				/>
			</div>
		</Abschnitt>
	);
};

const Chip: React.FC<{
	aktiv: boolean;
	onClick: () => void;
	children: React.ReactNode;
}> = ({ aktiv, onClick, children }) => (
	<button
		type="button"
		aria-pressed={aktiv}
		onClick={onClick}
		className={`rounded-full border px-3 py-1 text-sm ${
			aktiv
				? "border-bb-gruen bg-bb-gruen text-bb-blatt"
				: "border-bb-linie-dunkel bg-bb-blatt text-bb-tinte hover:border-bb-gruen"
		}`}
	>
		{children}
	</button>
);

const ArtAuswahl: React.FC<{ gattungen: Auswahl[]; arten: Auswahl[] }> = ({
	gattungen,
	arten,
}) => {
	const t = useBaumbuchText().filter;
	const sprache = useI18nStore((s) => s.language);
	const filter = useBaumFilterStore((s) => s.filter);
	const umschalten = useBaumFilterStore((s) => s.umschalten);
	const [suche, setSuche] = useState("");

	const q = suche.trim().toLocaleLowerCase("de");
	const zeilen = useMemo(() => {
		const passend = (a: Auswahl) => a.wert.toLocaleLowerCase("de").includes(q);
		const g = gattungen
			.filter(passend)
			.map((a) => ({ ...a, feld: "gattungen" as const }));
		// Arten erscheinen erst bei einer Suche, sonst wird die Liste zu lang.
		const ar = q
			? arten
					.filter(
						(a) => passend(a) && !gattungen.some((x) => x.wert === a.wert),
					)
					.map((a) => ({ ...a, feld: "arten" as const }))
			: [];
		return [...g, ...ar];
	}, [q, gattungen, arten]);

	const gewaehlt = [
		...filter.gattungen.map((wert) => ({ wert, feld: "gattungen" as const })),
		...filter.arten.map((wert) => ({ wert, feld: "arten" as const })),
	];

	return (
		<Abschnitt titel={t.artTitel}>
			{gewaehlt.length > 0 && (
				<div className="flex flex-wrap gap-2">
					{gewaehlt.map((w) => (
						<Chip
							key={w.feld + w.wert}
							aktiv
							onClick={() => umschalten(w.feld, w.wert)}
						>
							{w.wert} <span aria-hidden="true">×</span>
						</Chip>
					))}
				</div>
			)}
			<input
				type="search"
				value={suche}
				onChange={(e) => setSuche(e.target.value)}
				placeholder={t.suche}
				aria-label={t.suche}
				className="h-10 w-full border border-bb-linie-dunkel bg-[#fffdf8] px-3 text-bb-tinte placeholder:text-bb-grau focus:outline focus:outline-2 focus:outline-bb-gruen"
			/>
			<ul className="max-h-48 overflow-y-auto border border-bb-linie bg-[#fffdf8]">
				{zeilen.length === 0 && (
					<li className="px-3 py-2 font-serif italic text-bb-grau">
						{t.keineTreffer}
					</li>
				)}
				{zeilen.map((z) => {
					const an = filter[z.feld].includes(z.wert);
					return (
						<li key={z.feld + z.wert}>
							<label className="flex cursor-pointer items-center gap-3 px-3 py-1.5 hover:bg-bb-papier">
								<input
									type="checkbox"
									checked={an}
									onChange={() => umschalten(z.feld, z.wert)}
									className="h-4 w-4 accent-[#1f3d2b]"
								/>
								<span className="flex-1 text-bb-tinte">
									{z.wert}
									{z.feld === "arten" && (
										<span className="ml-2 text-xs text-bb-grau">{t.art}</span>
									)}
								</span>
								<span className="text-sm tabular-nums text-bb-grau">
									{zahl(z.anzahl, sprache)}
								</span>
							</label>
						</li>
					);
				})}
			</ul>
		</Abschnitt>
	);
};

export const BaumFilter: React.FC = () => {
	const t = useBaumbuchText().filter;
	const sprache = useI18nStore((s) => s.language);
	const hideFilterView = useFilterStore((s) => s.hideFilterView);
	const {
		filter,
		baeume,
		kontext,
		ladeBaeume,
		ladeKontext,
		umschalten,
		setSchalter,
		zuruecksetzen,
	} = useBaumFilterStore();

	useEffect(() => {
		ladeBaeume();
		ladeKontext();
	}, [ladeBaeume, ladeKontext]);

	const gattungen = useMemo(
		() => (baeume ? zaehlen(baeume, "gattung") : []),
		[baeume],
	);
	const arten = useMemo(() => (baeume ? zaehlen(baeume, "art") : []), [baeume]);
	const status = useMemo(
		() => (baeume ? zaehlen(baeume, "status") : []),
		[baeume],
	);
	const treffer = useMemo(
		() => (baeume ? anzahlTreffer(baeume, filter, kontext) : null),
		[baeume, filter, kontext],
	);
	const aufFaellliste = useMemo(
		() =>
			baeume
				? baeume.filter((b) => kontext.aufFaellliste.has(b.id ?? "")).length
				: 0,
		[baeume, kontext],
	);

	const aktiv = anzahlAktiv(filter) > 0;
	// Das Panel steht zweimal im DOM (Handy und Desktop), daher eindeutige IDs
	const titelId = useId();

	return (
		<div
			data-testid="filter-panel"
			className="pointer-events-auto flex w-full justify-center"
		>
			<section
				aria-labelledby={titelId}
				className="flex max-h-[calc(100svh-150px)] w-full flex-col overflow-hidden border border-bb-linie-dunkel bg-bb-blatt font-sans text-bb-tinte shadow-[0_2px_0_#d9cfbb,0_10px_30px_rgba(31,42,32,0.18)] sm:max-h-[calc(100svh-120px)] sm:rounded-sm"
			>
				<header className="flex items-start justify-between gap-4 px-5 pb-3 pt-4">
					<div>
						<h2
							id={titelId}
							className="font-serif text-2xl font-semibold text-bb-gruen"
						>
							{t.titel}
						</h2>
						<p
							role="status"
							aria-live="polite"
							className="text-sm text-bb-grau"
							data-testid="filter-ergebnis"
						>
							{treffer !== null && baeume
								? t.ergebnis(
										zahl(treffer, sprache),
										zahl(baeume.length, sprache),
									)
								: "…"}
						</p>
					</div>
					<button
						type="button"
						onClick={hideFilterView}
						aria-label={t.schliessen}
						className="-mr-1 h-9 w-9 text-2xl leading-none text-bb-grau hover:text-bb-rost"
					>
						×
					</button>
				</header>

				<div className="flex flex-col gap-4 overflow-y-auto px-5 pb-4">
					<Abschnitt titel={t.besondereTitel}>
						<div className="flex flex-wrap gap-2">
							<Chip
								aktiv={filter.faellliste}
								onClick={() => setSchalter("faellliste", !filter.faellliste)}
							>
								{t.faellliste} · {zahl(aufFaellliste, sprache)}
							</Chip>
							<Chip
								aktiv={filter.beitraege}
								onClick={() => setSchalter("beitraege", !filter.beitraege)}
							>
								{t.beitraege} · {zahl(kontext.mitBeitraegen.size, sprache)}
							</Chip>
						</div>
						{aufFaellliste === 0 && (
							<p className="text-xs italic text-bb-grau">
								{t.faelllisteHinweis}
							</p>
						)}
					</Abschnitt>
					<ArtAuswahl gattungen={gattungen} arten={arten} />
					<Schieberegler
						feld="stammumfang"
						titel={t.stammumfangTitel}
						einheit="cm"
						offen
					/>
					<Schieberegler
						feld="pflanzjahr"
						titel={t.pflanzjahrTitel}
						einheit=""
						offen={false}
					/>
					<Schieberegler feld="krone" titel={t.kroneTitel} einheit="m" offen />
					{status.length > 0 && (
						<Abschnitt titel={t.statusTitel}>
							<div className="flex flex-wrap gap-2">
								{status.map((s) => (
									<Chip
										key={s.wert}
										aktiv={filter.status.includes(s.wert)}
										onClick={() => umschalten("status", s.wert)}
									>
										{t.status[s.wert] ?? s.wert} · {zahl(s.anzahl, sprache)}
									</Chip>
								))}
							</div>
						</Abschnitt>
					)}
				</div>

				<footer className="flex items-center justify-between gap-3 border-t border-bb-linie bg-bb-papier px-5 py-3">
					<button
						type="button"
						onClick={zuruecksetzen}
						disabled={!aktiv}
						className="text-sm font-semibold text-bb-rost underline disabled:text-bb-grau disabled:no-underline"
					>
						{t.zuruecksetzen}
					</button>
					<button
						type="button"
						onClick={hideFilterView}
						className="h-11 bg-bb-gruen px-5 font-semibold text-bb-blatt hover:bg-[#173022]"
					>
						{t.zeigen}
					</button>
				</footer>
			</section>
		</div>
	);
};
