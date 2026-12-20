import React, { useCallback, useEffect, useState } from "react";
import { useI18nStore } from "../../i18n/i18n-store";
import { useUrlState } from "../../components/router/store";
import { useBaumbuchText } from "../i18n";
import { formatDatum } from "../format";
import {
	ApiFehler,
	Liste,
	ModerationsEintrag,
	entscheiden,
	moderationLaden,
} from "../nachrichten-api";

const LISTEN: Liste[] = ["pruefung", "gemeldet", "frei", "abgelehnt"];

const knopf =
	"h-10 px-4 text-sm font-semibold disabled:opacity-50 focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-bb-gruen";

const Karte: React.FC<{
	eintrag: ModerationsEintrag;
	onEntschieden: () => void;
}> = ({ eintrag, onEntschieden }) => {
	const m = useBaumbuchText().moderation;
	const sprache = useI18nStore((s) => s.language);
	const setPathname = useUrlState((s) => s.setPathname);
	const [grund, setGrund] = useState("");
	const [laeuft, setLaeuft] = useState(false);
	const [fehler, setFehler] = useState(false);

	const los = async (aktion: "freigeben" | "ablehnen") => {
		setLaeuft(true);
		setFehler(false);
		try {
			await entscheiden(eintrag.id, aktion, grund.trim());
			onEntschieden();
		} catch {
			setFehler(true);
		} finally {
			setLaeuft(false);
		}
	};

	const zeigeFreigeben = eintrag.status !== "frei" || eintrag.meldungen > 0;
	const zeigeAblehnen = eintrag.status !== "abgelehnt";

	return (
		<li
			data-testid="moderation-eintrag"
			className="flex flex-col gap-3 border border-bb-linie-dunkel bg-bb-blatt p-4 shadow-[0_2px_0_#d9cfbb]"
		>
			<div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-bb-grau">
				<span className="font-semibold text-bb-tinte">{eintrag.name}</span>
				<span>{formatDatum(eintrag.erstellt, sprache)}</span>
				{eintrag.meldungen > 0 && (
					<span className="rounded-full bg-bb-rost px-2 text-xs text-bb-blatt">
						{m.meldungen(eintrag.meldungen)}
					</span>
				)}
				{eintrag.entschieden && (
					<span>
						{m.entschieden(formatDatum(eintrag.entschieden, sprache))}
					</span>
				)}
			</div>
			<blockquote className="whitespace-pre-line break-words bg-[#fff7d9] px-4 py-3 font-serif italic text-bb-tinte">
				{eintrag.text}
			</blockquote>
			{eintrag.grund && (
				<p className="text-sm text-bb-grau">
					{m.grundAnzeige}: {eintrag.grund}
				</p>
			)}
			{eintrag.meldegruende.length > 0 && (
				<ul className="list-disc pl-5 text-sm text-bb-rost">
					{eintrag.meldegruende.map((g, i) => (
						<li key={i}>{g}</li>
					))}
				</ul>
			)}
			{eintrag.baumnummer && (
				<a
					href={`/baum/${encodeURIComponent(eintrag.baumnummer)}`}
					onClick={(e) => {
						e.preventDefault();
						setPathname(
							`/baum/${encodeURIComponent(eintrag.baumnummer ?? "")}`,
						);
					}}
					className="self-start text-sm text-bb-gruen underline"
				>
					{[eintrag.art_deutsch, eintrag.strasse, eintrag.baumnummer]
						.filter(Boolean)
						.join(" · ")}
					{" – "}
					{m.zumBaum}
				</a>
			)}
			<input
				type="text"
				value={grund}
				onChange={(e) => setGrund(e.target.value)}
				placeholder={m.grund}
				aria-label={m.grund}
				maxLength={300}
				className="h-10 w-full border border-bb-linie-dunkel bg-[#fffdf8] px-3 text-sm placeholder:text-bb-grau focus:outline focus:outline-2 focus:outline-bb-gruen"
			/>
			<div className="flex flex-wrap gap-2">
				{zeigeFreigeben && (
					<button
						type="button"
						disabled={laeuft}
						onClick={() => los("freigeben")}
						className={`${knopf} bg-bb-gruen text-bb-blatt hover:bg-[#173022]`}
					>
						{eintrag.status === "frei" ? m.behalten : m.freigeben}
					</button>
				)}
				{zeigeAblehnen && (
					<button
						type="button"
						disabled={laeuft}
						onClick={() => los("ablehnen")}
						className={`${knopf} border border-bb-rost text-bb-rost hover:bg-[#f6e9e0]`}
					>
						{eintrag.status === "frei" ? m.zurueckziehen : m.ablehnen}
					</button>
				)}
			</div>
			{fehler && (
				<p role="alert" className="text-sm text-bb-rost">
					{m.fehler}
				</p>
			)}
		</li>
	);
};

/** F14: Warteschlange der Moderation. Caddy schützt Seite und Schnittstelle mit einem Passwort. */
export const Moderation: React.FC = () => {
	const m = useBaumbuchText().moderation;
	const [liste, setListe] = useState<Liste>("pruefung");
	const [eintraege, setEintraege] = useState<ModerationsEintrag[] | null>(null);
	const [keinZugang, setKeinZugang] = useState(false);

	const laden = useCallback(async () => {
		try {
			setEintraege(await moderationLaden(liste));
			setKeinZugang(false);
		} catch (fehler) {
			setEintraege([]);
			setKeinZugang(fehler instanceof ApiFehler && fehler.status === 401);
		}
	}, [liste]);

	useEffect(() => {
		setEintraege(null);
		laden();
	}, [laden]);

	return (
		<main className="flex-1 overflow-y-auto">
			<div className="mx-auto flex max-w-3xl flex-col gap-6 px-5 py-8 text-bb-tinte">
				<header>
					<h1 className="font-serif text-3xl font-semibold text-bb-gruen">
						{m.titel}
					</h1>
					<p className="text-bb-grau">{m.untertitel}</p>
				</header>

				<div role="tablist" className="flex flex-wrap border-b border-bb-linie">
					{LISTEN.map((l) => (
						<button
							key={l}
							type="button"
							role="tab"
							aria-selected={liste === l}
							onClick={() => setListe(l)}
							className={`h-11 px-4 font-semibold ${
								liste === l
									? "border-b-2 border-bb-gruen text-bb-gruen"
									: "text-bb-grau hover:text-bb-rost"
							}`}
						>
							{m.listen[l]}
						</button>
					))}
				</div>

				{keinZugang && (
					<p className="font-serif italic text-bb-grau">{m.keinZugang}</p>
				)}
				{eintraege === null && (
					<p className="font-serif italic text-bb-grau">{m.laden}</p>
				)}
				{eintraege?.length === 0 && !keinZugang && (
					<p className="font-serif italic text-bb-grau">{m.leer}</p>
				)}
				{eintraege && eintraege.length > 0 && (
					<ul className="flex flex-col gap-4">
						{eintraege.map((e) => (
							<Karte key={e.id} eintrag={e} onEntschieden={laden} />
						))}
					</ul>
				)}
			</div>
		</main>
	);
};
