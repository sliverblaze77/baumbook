import React, { useEffect, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { useUrlState } from "../components/router/store";
import { useTreeStore } from "../components/tree-detail/stores/tree-store";
import { useI18nStore } from "../i18n/i18n-store";
import { useBaumbookText } from "./i18n";
import { useBaumSeite } from "./use-baum-seite";
import { blattLink, formatStichtag, formatZahl } from "./format";
import { Nachrichten } from "./nachrichten";
import { BaumSeite } from "./types";
import { FaelllisteHinweis } from "./faellliste/faellliste-hinweis";
import { useMapStore } from "../components/map/map-store";
import { useMapConstants } from "../components/map/hooks/use-map-constants";

/** Das Baumblatt im Herbarium-Stil (Konzept F3), ersetzt die Baumansicht von Gieß den Kiez. */
export const BaumBlatt: React.FC = () => {
	const [url, removeSearchParam] = useUrlState(
		useShallow((s) => [s.url, s.removeSearchParam]),
	);
	const { selectedTreeId, setSelectedTreeId, setHoveredTreeId } =
		useTreeStore();
	const t = useBaumbookText();
	const baumid = url.searchParams.get("treeId") ?? undefined;
	const zustand = useBaumSeite({ baumid });

	// Baum auf der Karte markieren (Rahmen), auch wenn das Blatt per Link geöffnet wurde
	useEffect(() => {
		if (baumid && baumid !== selectedTreeId) {
			setSelectedTreeId(baumid);
		}
	}, [baumid]);
	const map = useMapStore((s) => s.map);
	const { MAP_MAX_ZOOM_LEVEL, mapTreeZoomedInOffset } = useMapConstants();

	// Über einen Link geöffnet: Karte zum Baum bewegen, wenn er nicht schon nah im Bild ist.
	useEffect(() => {
		if (!map || zustand.phase !== "fertig") {
			return;
		}
		const ziel: [number, number] = [zustand.baum.lng, zustand.baum.lat];
		if (map.getZoom() >= 16 && map.getBounds()?.contains(ziel)) {
			return;
		}
		map.easeTo({
			center: ziel,
			zoom: MAP_MAX_ZOOM_LEVEL - 2,
			duration: 1500,
			essential: true,
			offset: mapTreeZoomedInOffset(window.innerWidth),
		});
	}, [map, zustand]);

	const schliessen = (e: React.MouseEvent) => {
		e.preventDefault();
		removeSearchParam("treeId");
		setSelectedTreeId(undefined);
		setHoveredTreeId(baumid);
	};

	return (
		<aside
			aria-label={t.blatt}
			className="pointer-events-auto flex h-full w-screen flex-col overflow-y-auto border-l border-bb-linie bg-bb-blatt font-sans text-bb-tinte lg:w-[520px] lg:min-w-[520px]"
		>
			<div className="flex justify-end px-6 pt-4">
				<a
					href="/map"
					onClick={schliessen}
					aria-label={t.schliessen}
					className="flex h-11 w-11 items-center justify-center text-bb-gruen hover:text-bb-rost"
				>
					<svg
						width="22"
						height="22"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						aria-hidden="true"
					>
						<path d="M6 6l12 12M18 6L6 18" />
					</svg>
				</a>
			</div>
			<div className="px-6 pb-10 sm:px-10">
				{zustand.phase === "laedt" && (
					<p className="font-serif italic text-bb-grau">{t.laden}</p>
				)}
				{(zustand.phase === "fehlt" || zustand.phase === "fehler") && (
					<p className="font-serif italic text-bb-grau">{t.nichtGefunden}</p>
				)}
				{zustand.phase === "fertig" && <BlattInhalt baum={zustand.baum} />}
			</div>
		</aside>
	);
};

const Blatt: React.FC = () => (
	<svg
		width="96"
		height="122"
		viewBox="0 0 150 190"
		aria-hidden="true"
		className="flex-none"
	>
		<path d="M75 182 L75 120" stroke="#1f3d2b" strokeWidth="2" fill="none" />
		<path
			d="M75 122 C30 110 14 70 30 40 C42 18 62 10 75 6 C88 10 108 18 120 40 C136 70 120 110 75 122 Z"
			fill="#dfe6d2"
			stroke="#1f3d2b"
			strokeWidth="2"
		/>
		<path
			d="M75 120 L75 14 M75 96 L44 74 M75 96 L106 74 M75 72 L48 52 M75 72 L102 52 M75 48 L58 34 M75 48 L92 34"
			stroke="#1f3d2b"
			strokeWidth="1.2"
			fill="none"
		/>
	</svg>
);

export const BlattInhalt: React.FC<{ baum: BaumSeite }> = ({ baum }) => {
	const t = useBaumbookText();
	const sprache = useI18nStore((s) => s.language);
	const [kopiert, setKopiert] = useState(false);
	const statusText = t.status[baum.status];
	const adresse = [baum.strasse, baum.hausnummer].filter(Boolean).join(" ");

	const teilen = async () => {
		if (!baum.baumnummer) {
			return;
		}
		await navigator.clipboard?.writeText(blattLink(baum.baumnummer));
		setKopiert(true);
		setTimeout(() => setKopiert(false), 2500);
	};

	return (
		<article className="flex flex-col gap-8">
			<header className="flex flex-col gap-5">
				<div className="flex justify-between gap-4 text-xs uppercase tracking-[0.1em] text-bb-grau">
					<span>
						{t.blatt} {baum.baumnummer ?? "–"}
					</span>
					<span className="text-right">{adresse}</span>
				</div>
				<div className="flex items-start gap-6">
					<Blatt />
					<div className="min-w-0">
						<h2 className="break-words font-serif text-4xl italic leading-tight text-bb-gruen">
							{baum.art_latein ?? baum.gattung_latein ?? t.unbekannt}
						</h2>
						<p className="mt-1 font-serif text-xl">
							{baum.art_deutsch ?? baum.gattung_deutsch}
						</p>
						{statusText && (
							<p className="mt-3 inline-block border-[1.5px] border-bb-rost px-3 py-1 text-xs font-semibold uppercase tracking-[0.06em] text-bb-rost">
								{statusText}
							</p>
						)}
					</div>
				</div>
			</header>

			<FaelllisteHinweis baumid={baum.baumid} />

			<section aria-labelledby="masse-titel">
				<h3 id="masse-titel" className="mb-1 font-serif text-xl font-semibold">
					{t.masseTitel}
				</h3>
				<div className="overflow-x-auto">
					<table className="w-full border-collapse text-sm tabular-nums">
						<thead>
							<tr className="border-b border-bb-linie text-left text-xs text-bb-grau">
								<th className="py-2 pr-3 font-normal">{t.stichtag}</th>
								<th className="py-2 pr-3 font-normal">{t.stammumfang}</th>
								<th className="py-2 pr-3 font-normal">{t.krone}</th>
								<th className="py-2 font-normal">{t.pflanzjahr}</th>
							</tr>
						</thead>
						<tbody>
							{baum.jahresstaende.map((j) => (
								<tr key={j.stichtag} className="border-b border-bb-linie">
									<td className="py-2 pr-3">
										{formatStichtag(j.stichtag, sprache)}
									</td>
									<td className="py-2 pr-3">
										{formatZahl(j.stammumfang, "cm", sprache) ?? "–"}
									</td>
									<td className="py-2 pr-3">
										{formatZahl(j.kronendurchmesser, "m", sprache) ?? "–"}
									</td>
									<td className="py-2">{j.pflanzjahr ?? "–"}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</section>

			<section aria-labelledby="chronik-titel">
				<h3
					id="chronik-titel"
					className="mb-3 font-serif text-xl font-semibold"
				>
					{t.chronikTitel}
				</h3>
				<dl className="grid grid-cols-[110px_minmax(0,1fr)] gap-y-2 text-sm leading-snug">
					{baum.pflanzjahr && (
						<>
							<dt className="font-serif italic text-bb-grau">
								{baum.pflanzjahr}
							</dt>
							<dd>{t.gepflanzt(baum.strasse ?? "")}</dd>
						</>
					)}
					{baum.jahresstaende.map((j) => (
						<React.Fragment key={j.stichtag}>
							<dt className="font-serif italic text-bb-grau">
								{formatStichtag(j.stichtag, sprache)}
							</dt>
							<dd>{t.imKataster}</dd>
						</React.Fragment>
					))}
				</dl>
			</section>

			<Nachrichten treeId={baum.id} />

			{baum.baumnummer && (
				<button
					type="button"
					onClick={teilen}
					className="h-11 self-start border-[1.5px] border-bb-gruen px-5 font-semibold text-bb-gruen hover:bg-bb-gruen hover:text-bb-blatt"
				>
					{kopiert ? t.kopiert : t.teilen}
				</button>
			)}
		</article>
	);
};
