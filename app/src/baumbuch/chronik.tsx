import React from "react";
import { useUrlState } from "../components/router/store";
import { useI18nStore } from "../i18n/i18n-store";
import { useBaumbuchText } from "./i18n";
import { formatStichtag } from "./format";
import { BaumSeite } from "./types";
import { ChronikEintrag, chronik } from "./chronik-logik";

const BaumLink: React.FC<{ baumnummer: string; baumart: string | null }> = ({
	baumnummer,
	baumart,
}) => {
	const t = useBaumbuchText();
	const setPathname = useUrlState((s) => s.setPathname);
	const pfad = `/baum/${encodeURIComponent(baumnummer)}`;
	return (
		<>
			<a
				href={pfad}
				onClick={(e) => {
					e.preventDefault();
					setPathname(pfad);
				}}
				className="font-semibold text-bb-gruen underline hover:text-bb-rost"
			>
				{t.chronik.baum(baumnummer)}
			</a>
			{baumart && <span className="text-bb-grau"> ({baumart})</span>}
		</>
	);
};

function Text({ e, strasse }: { e: ChronikEintrag; strasse: string }) {
	const t = useBaumbuchText();
	switch (e.art) {
		case "gepflanzt":
			return <>{t.gepflanzt(strasse)}</>;
		case "kataster":
			return <>{t.imKataster}</>;
		case "entfernt":
			return <span className="text-bb-rost">{t.chronik.entfernt}</span>;
		case "ersatzFuer":
			return (
				<>
					{t.chronik.ersatzFuer}{" "}
					<BaumLink baumnummer={e.baumnummer} baumart={e.baumart} />
				</>
			);
		case "ersetztDurch":
			return (
				<>
					{t.chronik.ersetztDurch}{" "}
					<BaumLink baumnummer={e.baumnummer} baumart={e.baumart} />
				</>
			);
		case "artGeaendert":
			return <>{t.chronik.artGeaendert(e.alt ?? "–", e.neu ?? "–")}</>;
		default:
			return null;
	}
}

/** Chronik im Baumblatt (Konzept, Baumseite: Zeitleiste mit Jahresständen, Fällung und Ersatz) */
export const Chronik: React.FC<{ baum: BaumSeite }> = ({ baum }) => {
	const t = useBaumbuchText();
	const sprache = useI18nStore((s) => s.language);
	const eintraege = chronik(baum);

	const datum = (e: ChronikEintrag): string => {
		if (e.art === "gepflanzt") {
			return String(e.jahr);
		}
		return e.datum ? formatStichtag(e.datum, sprache) : t.chronik.spaeter;
	};

	return (
		<section aria-labelledby="chronik-titel">
			<h3 id="chronik-titel" className="mb-3 font-serif text-xl font-semibold">
				{t.chronikTitel}
			</h3>
			<dl
				className="grid grid-cols-[110px_minmax(0,1fr)] gap-y-2 text-sm leading-snug"
				data-testid="chronik"
			>
				{eintraege.map((e, i) => (
					<React.Fragment key={`${e.art}-${i}`}>
						<dt className="font-serif italic text-bb-grau">{datum(e)}</dt>
						<dd>
							<Text e={e} strasse={baum.strasse ?? ""} />
						</dd>
					</React.Fragment>
				))}
			</dl>
		</section>
	);
};
