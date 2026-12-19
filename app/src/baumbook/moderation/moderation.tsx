import React, { useCallback, useEffect, useState } from "react";
import { supabaseClient } from "../../auth/supabase-client";
import { useI18nStore } from "../../i18n/i18n-store";
import { useUrlState } from "../../components/router/store";
import { useBaumbookText } from "../i18n";
import { formatDatum } from "../format";
import { useIstModeration } from "./use-ist-moderation";

interface Eintrag {
	id: number;
	text: string;
	mod_status: "pruefung" | "frei" | "abgelehnt";
	created_at: string;
	anzeigename: string | null;
	baumnummer: string | null;
	art_deutsch: string | null;
	strasse: string | null;
	meldungen: number;
	meldegruende: string[] | null;
}

interface Protokoll {
	id: number;
	aktion: "freigeben" | "ablehnen" | "sperren";
	grund: string | null;
	text_kopie: string;
	created_at: string;
	betroffen: string | null;
	entschieden_von: string | null;
}

type Aktion = Protokoll["aktion"];

const Karte: React.FC<{ eintrag: Eintrag; onEntschieden: () => void }> = ({
	eintrag,
	onEntschieden,
}) => {
	const t = useBaumbookText();
	const m = t.moderation;
	const sprache = useI18nStore((s) => s.language);
	const setPathname = useUrlState((s) => s.setPathname);
	const [grund, setGrund] = useState("");
	const [sperrenFragen, setSperrenFragen] = useState(false);
	const [laeuft, setLaeuft] = useState(false);
	const [fehler, setFehler] = useState(false);

	const entscheiden = async (aktion: Aktion) => {
		setLaeuft(true);
		setFehler(false);
		const { error } = await supabaseClient.rpc("nachricht_moderieren", {
			p_comment_id: eintrag.id,
			p_aktion: aktion,
			p_grund: grund.trim() || null,
		});
		setLaeuft(false);
		if (error) {
			setFehler(true);
			return;
		}
		onEntschieden();
	};

	const knopf =
		"h-10 px-4 text-sm font-semibold disabled:opacity-50 focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-bb-gruen";

	return (
		<li
			data-testid="moderation-eintrag"
			className="flex flex-col gap-3 border border-bb-linie-dunkel bg-bb-blatt p-4 shadow-[0_2px_0_#d9cfbb]"
		>
			<div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-bb-grau">
				<span className="font-semibold text-bb-tinte">
					{eintrag.anzeigename ?? t.nachrichten.ohneName}
				</span>
				<span>{formatDatum(eintrag.created_at, sprache)}</span>
				{eintrag.mod_status === "pruefung" && (
					<span className="rounded-full bg-bb-gruen px-2 text-xs text-bb-blatt">
						{m.inPruefung}
					</span>
				)}
				{eintrag.meldungen > 0 && (
					<span className="rounded-full bg-bb-rost px-2 text-xs text-bb-blatt">
						{m.meldungen(eintrag.meldungen)}
					</span>
				)}
			</div>
			<blockquote className="whitespace-pre-line break-words bg-[#fff7d9] px-4 py-3 font-serif italic text-bb-tinte">
				{eintrag.text}
			</blockquote>
			{eintrag.meldegruende && eintrag.meldegruende.length > 0 && (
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
				<button
					type="button"
					disabled={laeuft}
					onClick={() => entscheiden("freigeben")}
					className={`${knopf} bg-bb-gruen text-bb-blatt hover:bg-[#173022]`}
				>
					{m.freigeben}
				</button>
				<button
					type="button"
					disabled={laeuft}
					onClick={() => entscheiden("ablehnen")}
					className={`${knopf} border border-bb-rost text-bb-rost hover:bg-[#f6e9e0]`}
				>
					{m.ablehnen}
				</button>
				{sperrenFragen ? (
					<button
						type="button"
						disabled={laeuft}
						onClick={() => entscheiden("sperren")}
						className={`${knopf} bg-bb-rost text-bb-blatt hover:bg-[#6f2f0e]`}
					>
						{m.sperrenBestaetigen}
					</button>
				) : (
					<button
						type="button"
						disabled={laeuft}
						onClick={() => setSperrenFragen(true)}
						className={`${knopf} text-bb-grau underline hover:text-bb-rost`}
					>
						{m.sperren}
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

export const Moderation: React.FC = () => {
	const t = useBaumbookText();
	const m = t.moderation;
	const sprache = useI18nStore((s) => s.language);
	const ist = useIstModeration();
	const [liste, setListe] = useState<Eintrag[] | null>(null);
	const [protokoll, setProtokoll] = useState<Protokoll[]>([]);

	const laden = useCallback(async () => {
		const [w, p] = await Promise.all([
			supabaseClient
				.from("moderation_warteschlange")
				.select("*")
				.order("created_at", { ascending: true }),
			supabaseClient
				.from("moderation_protokoll")
				.select("*")
				.order("created_at", { ascending: false })
				.limit(20),
		]);
		setListe(w.error ? [] : (w.data as Eintrag[]));
		setProtokoll(p.error ? [] : (p.data as Protokoll[]));
	}, []);

	useEffect(() => {
		if (ist) {
			laden();
		}
	}, [ist, laden]);

	return (
		<main className="flex-1 overflow-y-auto">
			<div className="mx-auto flex max-w-3xl flex-col gap-6 px-5 py-8 text-bb-tinte">
				<header>
					<h1 className="font-serif text-3xl font-semibold text-bb-gruen">
						{m.titel}
					</h1>
					<p className="text-bb-grau">{m.untertitel}</p>
				</header>

				{ist === false && (
					<p className="font-serif italic text-bb-grau">{m.keinZugang}</p>
				)}
				{ist && liste === null && (
					<p className="font-serif italic text-bb-grau">{m.laden}</p>
				)}
				{ist && liste?.length === 0 && (
					<p className="font-serif italic text-bb-grau">{m.leer}</p>
				)}
				{ist && liste && liste.length > 0 && (
					<ul className="flex flex-col gap-4">
						{liste.map((e) => (
							<Karte key={e.id} eintrag={e} onEntschieden={laden} />
						))}
					</ul>
				)}

				{ist && (
					<section
						aria-labelledby="protokoll-titel"
						className="flex flex-col gap-2 border-t border-bb-linie pt-6"
					>
						<h2
							id="protokoll-titel"
							className="font-serif text-xl font-semibold text-bb-gruen"
						>
							{m.protokollTitel}
						</h2>
						{protokoll.length === 0 ? (
							<p className="font-serif italic text-bb-grau">
								{m.protokollLeer}
							</p>
						) : (
							<ol
								className="flex flex-col divide-y divide-bb-linie text-sm"
								data-testid="moderation-protokoll"
							>
								{protokoll.map((p) => (
									<li key={p.id} className="flex flex-col gap-0.5 py-2">
										<span>
											<span className="text-bb-grau">
												{formatDatum(p.created_at, sprache)} ·{" "}
											</span>
											<span
												className={
													p.aktion === "freigeben"
														? "text-bb-gruen"
														: "text-bb-rost"
												}
											>
												{m.aktion[p.aktion]}
											</span>{" "}
											<span className="text-bb-grau">
												{m.durch} {p.entschieden_von ?? "–"}
											</span>
										</span>
										<span className="truncate font-serif italic">
											„{p.text_kopie}“ – {p.betroffen ?? t.nachrichten.ohneName}
										</span>
										{p.grund && <span className="text-bb-grau">{p.grund}</span>}
									</li>
								))}
							</ol>
						)}
					</section>
				)}
			</div>
		</main>
	);
};
