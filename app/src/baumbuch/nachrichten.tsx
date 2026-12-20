import React, { useCallback, useEffect, useId, useState } from "react";
import { useI18nStore } from "../i18n/i18n-store";
import { useBaumbuchText } from "./i18n";
import { formatDatum } from "./format";
import {
	ApiFehler,
	Nachricht,
	anpinnen,
	melden,
	nachrichtenLaden,
} from "./nachrichten-api";

export const MAX_ZEICHEN = 500;
export const MAX_NAME = 60;

const ZETTEL = ["bg-[#fff7d9]", "bg-[#eef3e4]", "bg-[#f6e9e0]"];
const NADEL = ["#8a3b12", "#1f3d2b", "#6b6252"];

const feld =
	"w-full border border-bb-linie-dunkel bg-[#fffdf8] px-3 py-2 text-bb-tinte placeholder:text-bb-grau focus:outline focus:outline-2 focus:outline-bb-gruen";

/** F13: Nachrichten an einen Baum pinnen, ohne Konto. Sichtbar erst nach Freigabe (F14). */
export const Nachrichten: React.FC<{ baumid: number }> = ({ baumid }) => {
	const t = useBaumbuchText().nachrichten;
	const sprache = useI18nStore((s) => s.language);
	const id = useId();

	const [liste, setListe] = useState<Nachricht[]>([]);
	const [name, setName] = useState("");
	const [text, setText] = useState("");
	// Honigtopf: für Menschen unsichtbar, Bots füllen es aus
	const [website, setWebsite] = useState("");
	const [sendet, setSendet] = useState(false);
	const [meldung, setMeldung] = useState<string | null>(null);
	const [gemeldet, setGemeldet] = useState<number[]>([]);

	const laden = useCallback(async () => {
		try {
			setListe(await nachrichtenLaden(baumid));
		} catch {
			setListe([]);
		}
	}, [baumid]);

	useEffect(() => {
		setListe([]);
		setMeldung(null);
		laden();
	}, [laden]);

	const sauberName = name.trim();
	const sauberText = text.trim();
	const zuLang = sauberText.length > MAX_ZEICHEN;
	const bereit =
		sauberName.length > 0 &&
		sauberName.length <= MAX_NAME &&
		sauberText.length > 0 &&
		!zuLang;

	const absenden = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!bereit) {
			return;
		}
		setSendet(true);
		setMeldung(null);
		try {
			await anpinnen({
				baum: baumid,
				name: sauberName,
				text: sauberText,
				website,
			});
			setText("");
			setMeldung(t.gesendet);
		} catch (fehler) {
			setMeldung(
				fehler instanceof ApiFehler && fehler.status === 429
					? t.limit
					: t.fehler,
			);
		} finally {
			setSendet(false);
		}
	};

	const meldenKlick = async (nid: number) => {
		try {
			await melden(nid, "");
		} finally {
			setGemeldet((g) => [...g, nid]);
		}
	};

	return (
		<section
			aria-labelledby="nachrichten-titel"
			className="flex flex-col gap-3"
		>
			<div>
				<h3
					id="nachrichten-titel"
					className="font-serif text-xl font-semibold text-bb-gruen"
				>
					{t.titel}
				</h3>
				<p className="text-sm text-bb-grau">{t.untertitel}</p>
			</div>

			{liste.length === 0 ? (
				<p className="font-serif italic text-bb-grau">{t.keine}</p>
			) : (
				<ul className="mt-2 grid grid-cols-1 gap-5 sm:grid-cols-2">
					{liste.map((n, i) => (
						<li
							key={n.id}
							data-testid="nachricht"
							className={`relative px-4 pb-3 pt-5 shadow-[2px_3px_0_#e4d9c3] ${ZETTEL[i % 3]} ${
								i % 2 ? "rotate-1" : "-rotate-1"
							}`}
						>
							<svg
								aria-hidden="true"
								width="16"
								height="20"
								viewBox="0 0 16 20"
								className="absolute -top-2 left-1/2 -ml-2"
							>
								<circle cx="8" cy="6" r="5.5" fill={NADEL[i % 3]} />
								<path d="M8 11v8" stroke="#3a2a1e" strokeWidth="2" />
							</svg>
							<blockquote className="whitespace-pre-line break-words font-serif italic leading-snug text-bb-tinte">
								{n.text}
							</blockquote>
							<p className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-bb-grau">
								<span>
									{n.name} · {formatDatum(n.erstellt, sprache)}
								</span>
								{gemeldet.includes(n.id) ? (
									<span className="ml-auto italic">{t.gemeldet}</span>
								) : (
									<button
										type="button"
										onClick={() => meldenKlick(n.id)}
										className="ml-auto underline hover:text-bb-rost"
									>
										{t.melden}
									</button>
								)}
							</p>
						</li>
					))}
				</ul>
			)}

			<form onSubmit={absenden} className="mt-3 flex flex-col gap-2">
				<p className="font-serif font-semibold text-bb-tinte">{t.formLabel}</p>
				<label htmlFor={`${id}-name`} className="text-sm text-bb-tinte">
					{t.nameLabel}
				</label>
				<input
					id={`${id}-name`}
					type="text"
					autoComplete="nickname"
					maxLength={MAX_NAME}
					value={name}
					onChange={(e) => setName(e.target.value)}
					placeholder={t.namePlatzhalter}
					className={`${feld} h-11`}
				/>
				<label htmlFor={`${id}-text`} className="text-sm text-bb-tinte">
					{t.textLabel}
				</label>
				<textarea
					id={`${id}-text`}
					rows={3}
					value={text}
					onChange={(e) => setText(e.target.value)}
					placeholder={t.platzhalter}
					aria-invalid={zuLang}
					aria-describedby={`${id}-hinweis`}
					className={`${feld} resize-y`}
				/>
				<div
					aria-hidden="true"
					className="absolute -left-[9999px] h-px w-px overflow-hidden"
				>
					<label htmlFor={`${id}-website`}>{t.honigtopf}</label>
					<input
						id={`${id}-website`}
						type="text"
						tabIndex={-1}
						autoComplete="off"
						value={website}
						onChange={(e) => setWebsite(e.target.value)}
					/>
				</div>
				<div className="flex flex-wrap items-center gap-3">
					<button
						type="submit"
						disabled={sendet || !bereit}
						className="h-11 bg-bb-rost px-5 font-semibold text-bb-blatt hover:bg-[#6f2f0e] disabled:opacity-50"
					>
						{sendet ? t.sendet : t.anpinnen}
					</button>
					<span id={`${id}-hinweis`} className="text-xs text-bb-grau">
						{zuLang ? t.zuLang(MAX_ZEICHEN) : t.hinweis}
					</span>
				</div>
				{meldung && (
					<p role="status" className="text-sm text-bb-gruen">
						{meldung}
					</p>
				)}
			</form>
		</section>
	);
};
