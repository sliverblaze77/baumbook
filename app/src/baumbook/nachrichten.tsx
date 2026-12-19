import React, { useCallback, useEffect, useState } from "react";
import { supabaseClient } from "../auth/supabase-client";
import { useAuthStore } from "../auth/auth-store";
import { useI18nStore } from "../i18n/i18n-store";
import { useUrlState } from "../components/router/store";
import { useBaumbookText } from "./i18n";
import { formatDatum } from "./format";
import { Nachricht } from "./types";

export const MAX_ZEICHEN = 500;

const ZETTEL = ["bg-[#fff7d9]", "bg-[#eef3e4]", "bg-[#f6e9e0]"];
const NADEL = ["#8a3b12", "#1f3d2b", "#6b6252"];

export const Nachrichten: React.FC<{ treeId: string }> = ({ treeId }) => {
	const t = useBaumbookText().nachrichten;
	const sprache = useI18nStore((s) => s.language);
	const isLoggedIn = useAuthStore((s) => s.isLoggedIn());
	const setPathname = useUrlState((s) => s.setPathname);

	const [liste, setListe] = useState<Nachricht[]>([]);
	const [text, setText] = useState("");
	const [sendet, setSendet] = useState(false);
	const [meldung, setMeldung] = useState<string | null>(null);

	const laden = useCallback(async () => {
		const { data, error } = await supabaseClient
			.from("comment_public")
			.select("*")
			.eq("tree_id", treeId)
			.order("created_at", { ascending: false });
		if (!error && data) {
			setListe(data as Nachricht[]);
		}
	}, [treeId]);

	useEffect(() => {
		setListe([]);
		setMeldung(null);
		laden();
	}, [laden, isLoggedIn]);

	const anpinnen = async (e: React.FormEvent) => {
		e.preventDefault();
		const sauber = text.trim();
		if (!sauber || sauber.length > MAX_ZEICHEN) {
			return;
		}
		setSendet(true);
		setMeldung(null);
		const { error } = await supabaseClient
			.from("comment")
			.insert({ tree_id: treeId, text: sauber });
		setSendet(false);
		if (error) {
			const texte: Record<string, string> = {
				P0429: t.tageslimit,
				P0403: t.gesperrt,
			};
			setMeldung(texte[error.code] ?? t.fehler);
			return;
		}
		setText("");
		setMeldung(t.gesendet);
		laden();
	};

	const loeschen = async (id: number) => {
		const { error } = await supabaseClient
			.from("comment")
			.delete()
			.eq("id", id);
		if (!error) {
			laden();
		}
	};

	const [gemeldet, setGemeldet] = useState<number[]>([]);
	const melden = async (id: number) => {
		const { error } = await supabaseClient
			.from("report")
			.insert({ comment_id: id });
		// 23505: schon gemeldet, das zählt ebenfalls als erledigt
		if (!error || error.code === "23505") {
			setGemeldet((g) => [...g, id]);
		}
	};

	const zuLang = text.trim().length > MAX_ZEICHEN;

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
									{n.anzeigename ?? t.ohneName} ·{" "}
									{formatDatum(n.created_at, sprache)}
								</span>
								{n.mod_status === "pruefung" && (
									<span className="italic">({t.inPruefung})</span>
								)}
								{isLoggedIn &&
									!n.ist_eigene &&
									(gemeldet.includes(n.id) ? (
										<span className="ml-auto italic">{t.gemeldet}</span>
									) : (
										<button
											type="button"
											onClick={() => melden(n.id)}
											className="ml-auto underline hover:text-bb-rost"
										>
											{t.melden}
										</button>
									))}
								{n.ist_eigene && (
									<button
										type="button"
										onClick={() => loeschen(n.id)}
										className="ml-auto underline hover:text-bb-rost"
									>
										{t.loeschen}
									</button>
								)}
							</p>
						</li>
					))}
				</ul>
			)}

			{isLoggedIn ? (
				<form onSubmit={anpinnen} className="mt-3 flex flex-col gap-2">
					<label
						htmlFor="nachricht"
						className="font-serif font-semibold text-bb-tinte"
					>
						{t.formLabel}
					</label>
					<textarea
						id="nachricht"
						rows={3}
						value={text}
						onChange={(e) => setText(e.target.value)}
						placeholder={t.platzhalter}
						aria-invalid={zuLang}
						aria-describedby="nachricht-hinweis"
						className="w-full resize-y border border-bb-linie-dunkel bg-[#fffdf8] px-3 py-2 text-bb-tinte placeholder:text-bb-grau focus:outline focus:outline-2 focus:outline-bb-gruen"
					/>
					<div className="flex flex-wrap items-center gap-3">
						<button
							type="submit"
							disabled={sendet || zuLang || text.trim().length === 0}
							className="h-11 bg-bb-rost px-5 font-semibold text-bb-blatt hover:bg-[#6f2f0e] disabled:opacity-50"
						>
							{sendet ? t.sendet : t.anpinnen}
						</button>
						<span id="nachricht-hinweis" className="text-xs text-bb-grau">
							{zuLang ? t.zuLang(MAX_ZEICHEN) : t.hinweis}
						</span>
					</div>
					{meldung && (
						<p role="status" className="text-sm text-bb-gruen">
							{meldung}
						</p>
					)}
				</form>
			) : (
				<p className="mt-3 text-sm text-bb-tinte">
					{t.anmeldenHinweis}{" "}
					<a
						href="/profile"
						onClick={(e) => {
							e.preventDefault();
							setPathname("/profile");
						}}
						className="font-semibold text-bb-rost underline"
					>
						{t.anmelden}
					</a>
				</p>
			)}
		</section>
	);
};
