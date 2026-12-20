import React from "react";
import { useBaumbookText } from "../i18n";
import { FaelllisteZeile, ersatzZugesagt } from "./faellliste-logik";

/** F4: Hinweis im Baumblatt, wenn der Baum auf einer Fällliste steht. Neueste Liste zuerst. */
export const FaelllisteHinweis: React.FC<{
	zeilen: FaelllisteZeile[];
	gefaellt?: boolean;
}> = ({ zeilen: alle, gefaellt = false }) => {
	const t = useBaumbookText().faellliste;
	const zeilen = [...alle].sort((a, b) => b.stand.localeCompare(a.stand));

	if (zeilen.length === 0) {
		return null;
	}

	return (
		<section
			aria-labelledby="faellliste-titel"
			data-testid="faellliste-hinweis"
			className="flex flex-col gap-3 border-l-4 border-bb-orange bg-bb-papier px-4 py-3"
		>
			<h3
				id="faellliste-titel"
				className="font-serif text-xl font-semibold text-bb-rost"
			>
				{gefaellt ? t.hinweisTitelGefaellt : t.hinweisTitel}
			</h3>
			{zeilen.map((z) => {
				const ersatz = ersatzZugesagt(z);
				let ersatzText = t.ersatzUnbekannt;
				if (ersatz !== null) {
					ersatzText = ersatz ? t.ersatzJa : t.ersatzNein;
				}
				return (
					<dl
						key={z.match_id}
						className="grid grid-cols-[120px_minmax(0,1fr)] gap-y-1 text-sm leading-snug"
					>
						<dt className="text-bb-grau">{t.liste}</dt>
						<dd>
							{z.liste}
							{z.nr !== null && ` · Nr. ${z.nr}`}
						</dd>
						<dt className="text-bb-grau">{t.grund}</dt>
						<dd>{z.schadbild ?? "–"}</dd>
						<dt className="text-bb-grau">{t.ersatz}</dt>
						<dd>{ersatzText}</dd>
						<dt className="text-bb-grau">{t.zuordnung}</dt>
						<dd>
							<span className="font-semibold">{t.qualitaet[z.qualitaet]}</span>
							<span className="text-bb-grau">
								{" "}
								· {t.qualitaetErklaerung[z.qualitaet]}
							</span>
						</dd>
					</dl>
				);
			})}
		</section>
	);
};
