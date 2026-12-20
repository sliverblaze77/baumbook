import React, { useEffect, useId, useMemo, useState } from "react";
import { bilanzLaden, faelllisteLaden } from "../daten";
import { useUrlState } from "../../components/router/store";
import { useBaumbuchText } from "../i18n";
import {
	BilanzZeile,
	FaelllisteZeile,
	bilanzCsv,
	bilanzSumme,
	ersatzZugesagt,
	offen,
	stadtteile,
	stuText,
	zuordnungGilt,
} from "./faellliste-logik";

const ALLE = "";
const START_STADTTEIL = "Finkenwerder";

type Ansicht = "eintraege" | "bilanz";

const knopf =
	"h-10 px-4 text-sm font-semibold disabled:opacity-50 focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-bb-gruen";

/** Neueste Liste zuerst, darin nach Stadtteil und Nummer wie in der Liste */
function sortiert(zeilen: FaelllisteZeile[]): FaelllisteZeile[] {
	return [...zeilen].sort(
		(a, b) =>
			b.stand.localeCompare(a.stand) ||
			a.stadtteil.localeCompare(b.stadtteil, "de") ||
			(a.nr ?? 0) - (b.nr ?? 0) ||
			a.position - b.position,
	);
}

const Herkunft: React.FC<{ zeile: FaelllisteZeile }> = ({ zeile: z }) => {
	const t = useBaumbuchText().faellliste;
	return (
		<p className="flex flex-wrap gap-x-3 text-xs text-bb-grau">
			<span>
				{z.stadtteil}
				{z.nr !== null && ` · Nr. ${z.nr}`}
			</span>
			{z.kandidaten !== null && z.qualitaet !== "eindeutig" && (
				<span>{t.kandidaten(z.kandidaten)}</span>
			)}
			{z.abweichung_cm !== null && z.abweichung_cm > 0 && (
				<span>{t.abweichung(z.abweichung_cm)}</span>
			)}
			{z.notiz && <span className="italic">{z.notiz}</span>}
		</p>
	);
};

const Eintrag: React.FC<{ zeile: FaelllisteZeile }> = ({ zeile: z }) => {
	const t = useBaumbuchText().faellliste;
	const setPathname = useUrlState((s) => s.setPathname);
	const gilt = zuordnungGilt(z.qualitaet);
	const ersatz = ersatzZugesagt(z);
	let ersatzText = t.ersatzUnbekannt;
	if (ersatz !== null) {
		ersatzText = ersatz ? t.ersatzJa : t.ersatzNein;
	}

	return (
		<li
			data-testid="faellliste-eintrag"
			className="flex flex-col gap-2 border border-bb-linie-dunkel bg-bb-blatt p-4 shadow-[0_2px_0_#d9cfbb]"
		>
			<div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
				<span className="font-serif text-lg font-semibold">
					{z.strasse_kataster ?? z.strasse_roh}
				</span>
				<span className="flex items-center gap-2 text-sm">
					<span
						aria-hidden="true"
						className={`inline-block h-2.5 w-2.5 rounded-full ${gilt ? "bg-bb-orange" : "border border-bb-grau"}`}
					/>
					<span className={gilt ? "font-semibold" : "text-bb-grau"}>
						{t.qualitaet[z.qualitaet]}
					</span>
				</span>
			</div>
			<p className="text-sm">
				{z.baumart ?? "–"} · {stuText(z)}
				{z.anzahl > 1 && ` · ${t.baeume(z.anzahl)}`}
				<span className="text-bb-grau">
					{" "}
					· {t.ersatz} {ersatzText}
				</span>
			</p>
			{z.schadbild && (
				<p className="font-serif text-sm italic text-bb-grau">{z.schadbild}</p>
			)}
			<Herkunft zeile={z} />
			<div className="flex flex-wrap gap-3">
				{z.baumnummer && (
					<a
						href={`/baum/${encodeURIComponent(z.baumnummer)}`}
						onClick={(e) => {
							e.preventDefault();
							setPathname(`/baum/${encodeURIComponent(z.baumnummer ?? "")}`);
						}}
						className="text-sm font-semibold text-bb-gruen underline hover:text-bb-rost"
					>
						{gilt ? t.baum : t.moeglicherBaum} {z.baumnummer}
					</a>
				)}
			</div>
		</li>
	);
};

const Bilanz: React.FC<{ zeilen: BilanzZeile[]; stadtteil: string }> = ({
	zeilen,
	stadtteil,
}) => {
	const t = useBaumbuchText().faellliste;
	const s = t.spalten;
	const summe = bilanzSumme(zeilen);
	const kopf: Record<keyof BilanzZeile, string> = {
		bezirk: s.bezirk,
		stadtteil: s.stadtteil,
		strasse: s.strasse,
		faellungen: s.faellungen,
		ersatz_zugesagt: s.ersatzZugesagt,
		altbaum_steht: s.altbaumSteht,
		gefaellt: s.gefaellt,
		ersatz_erkannt: s.ersatzErkannt,
		differenz: s.differenz,
		listen: s.listen,
	};

	const herunterladen = () => {
		const blob = new Blob([bilanzCsv(zeilen, kopf)], {
			type: "text/csv;charset=utf-8",
		});
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = `baumbuch-bilanz-${(stadtteil || "hamburg-mitte").toLowerCase().replace(/\s+/g, "-")}.csv`;
		a.click();
		URL.revokeObjectURL(url);
	};

	const zahl = "py-2 pl-3 text-right tabular-nums";
	return (
		<section className="flex flex-col gap-3">
			<div className="overflow-x-auto border border-bb-linie-dunkel bg-bb-blatt">
				<table className="w-full border-collapse text-sm" data-testid="bilanz">
					<thead>
						<tr className="border-b border-bb-linie-dunkel text-left text-xs text-bb-grau">
							{!stadtteil && (
								<th className="px-3 py-2 font-normal">{s.stadtteil}</th>
							)}
							<th className="px-3 py-2 font-normal">{s.strasse}</th>
							<th className={`${zahl} font-normal`}>{s.faellungen}</th>
							<th className={`${zahl} font-normal`}>{s.ersatzZugesagt}</th>
							<th className={`${zahl} font-normal`}>{s.altbaumSteht}</th>
							<th className={`${zahl} font-normal`}>{s.gefaellt}</th>
							<th className={`${zahl} font-normal`}>{s.ersatzErkannt}</th>
							<th className={`${zahl} pr-3 font-normal`}>{s.differenz}</th>
						</tr>
					</thead>
					<tbody>
						{zeilen.map((z) => (
							<tr
								key={`${z.stadtteil}-${z.strasse}`}
								className="border-b border-bb-linie"
							>
								{!stadtteil && <td className="px-3 py-2">{z.stadtteil}</td>}
								<td className="px-3 py-2">{z.strasse}</td>
								<td className={zahl}>{z.faellungen}</td>
								<td className={zahl}>{z.ersatz_zugesagt}</td>
								<td className={zahl}>{z.altbaum_steht}</td>
								<td className={zahl}>{z.gefaellt}</td>
								<td className={zahl}>{z.ersatz_erkannt}</td>
								<td className={`${zahl} pr-3`}>{z.differenz}</td>
							</tr>
						))}
					</tbody>
					<tfoot>
						<tr className="font-semibold" data-testid="bilanz-summe">
							<td className="px-3 py-2" colSpan={stadtteil ? 1 : 2}>
								{t.summe}
							</td>
							<td className={zahl}>{summe.faellungen}</td>
							<td className={zahl}>{summe.ersatz_zugesagt}</td>
							<td className={zahl}>{summe.altbaum_steht}</td>
							<td className={zahl}>{summe.gefaellt}</td>
							<td className={zahl}>{summe.ersatz_erkannt}</td>
							<td className={`${zahl} pr-3`}>{summe.differenz}</td>
						</tr>
					</tfoot>
				</table>
			</div>
			<p className="text-xs text-bb-grau">{t.bilanzErklaerung}</p>
			<button
				type="button"
				onClick={herunterladen}
				className={`${knopf} self-start border-[1.5px] border-bb-gruen text-bb-gruen hover:bg-bb-gruen hover:text-bb-blatt`}
			>
				{t.csv}
			</button>
		</section>
	);
};

/** M4: Seite „Fällliste“ mit Einträgen (F4/F5) und Bilanz (F6). */
export const FaelllisteSeite: React.FC = () => {
	const t = useBaumbuchText().faellliste;
	const url = useUrlState((s) => s.url);
	const addSearchParam = useUrlState((s) => s.addSearchParam);
	const ansicht: Ansicht =
		url.searchParams.get("ansicht") === "bilanz" ? "bilanz" : "eintraege";
	const stadtteil = url.searchParams.get("stadtteil") ?? START_STADTTEIL;
	const [zeilen, setZeilen] = useState<FaelllisteZeile[] | null>(null);
	const [bilanz, setBilanz] = useState<BilanzZeile[]>([]);
	const [nurOffene, setNurOffene] = useState(false);
	const auswahlId = useId();

	useEffect(() => {
		Promise.all([faelllisteLaden(), bilanzLaden()])
			.then(([z, b]) => {
				setZeilen(sortiert(z));
				setBilanz(b);
			})
			.catch(() => setZeilen([]));
	}, []);

	const alleStadtteile = useMemo(() => stadtteile(bilanz), [bilanz]);
	const sichtbar = useMemo(
		() =>
			(zeilen ?? []).filter(
				(z) =>
					(stadtteil === ALLE || z.stadtteil === stadtteil) &&
					(!nurOffene || offen(z)),
			),
		[zeilen, stadtteil, nurOffene],
	);
	const listen = useMemo(() => {
		const n = new Map<
			number,
			{ titel: string; stand: string; zeilen: FaelllisteZeile[] }
		>();
		for (const z of sichtbar) {
			const l = n.get(z.list_id) ?? {
				titel: z.liste,
				stand: z.stand,
				zeilen: [],
			};
			l.zeilen.push(z);
			n.set(z.list_id, l);
		}
		return [...n.values()];
	}, [sichtbar]);
	const bilanzSichtbar = useMemo(
		() => bilanz.filter((b) => stadtteil === ALLE || b.stadtteil === stadtteil),
		[bilanz, stadtteil],
	);

	const tab = (wert: Ansicht, text: string) => (
		<button
			type="button"
			role="tab"
			aria-selected={ansicht === wert}
			onClick={() => addSearchParam("ansicht", wert)}
			className={`h-11 px-4 font-semibold ${
				ansicht === wert
					? "border-b-2 border-bb-gruen text-bb-gruen"
					: "text-bb-grau hover:text-bb-rost"
			}`}
		>
			{text}
		</button>
	);

	return (
		<main className="flex-1 overflow-y-auto">
			<div className="mx-auto flex max-w-4xl flex-col gap-6 px-5 py-8 text-bb-tinte">
				<header className="flex flex-col gap-1">
					<h1 className="font-serif text-3xl font-semibold text-bb-gruen">
						{t.titel}
					</h1>
					<p className="text-bb-grau">{t.untertitel}</p>
				</header>

				<div className="flex flex-wrap items-end justify-between gap-4 border-b border-bb-linie">
					<div role="tablist" className="flex">
						{tab("eintraege", t.tabEintraege)}
						{tab("bilanz", t.tabBilanz)}
					</div>
					<label
						htmlFor={auswahlId}
						className="mb-2 flex items-center gap-2 text-sm text-bb-grau"
					>
						{t.stadtteil}
						<select
							id={auswahlId}
							value={stadtteil}
							onChange={(e) => addSearchParam("stadtteil", e.target.value)}
							className="h-10 border border-bb-linie-dunkel bg-bb-blatt px-2 text-bb-tinte"
						>
							<option value={ALLE}>{t.alleStadtteile}</option>
							{alleStadtteile.map((s) => (
								<option key={s} value={s}>
									{s}
								</option>
							))}
						</select>
					</label>
				</div>

				{zeilen === null && (
					<p className="font-serif italic text-bb-grau">{t.laden}</p>
				)}

				{zeilen !== null && ansicht === "bilanz" && (
					<Bilanz zeilen={bilanzSichtbar} stadtteil={stadtteil} />
				)}

				{zeilen !== null && ansicht === "eintraege" && (
					<>
						<label className="flex items-center gap-2 text-sm">
							<input
								type="checkbox"
								checked={nurOffene}
								onChange={(e) => setNurOffene(e.target.checked)}
								className="h-4 w-4 accent-bb-gruen"
							/>
							{t.nurOffene}
						</label>
						{listen.length === 0 && (
							<p className="font-serif italic text-bb-grau">{t.leer}</p>
						)}
						{listen.map((l) => (
							<section key={l.titel} className="flex flex-col gap-3">
								<h2 className="font-serif text-xl font-semibold text-bb-gruen">
									{l.titel}
									<span className="ml-2 font-sans text-sm font-normal text-bb-grau">
										{t.baeume(l.zeilen.reduce((n, z) => n + z.anzahl, 0))}
									</span>
								</h2>
								<ul className="flex flex-col gap-3">
									{l.zeilen.map((z) => (
										<Eintrag key={z.match_id} zeile={z} />
									))}
								</ul>
							</section>
						))}
					</>
				)}

				<p className="text-xs text-bb-grau">{t.quelle}</p>
			</div>
		</main>
	);
};
