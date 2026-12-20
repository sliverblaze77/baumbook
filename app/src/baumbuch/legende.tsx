import React, { useState } from "react";
import { useBaumbuchText } from "./i18n";
import { FAELLLISTE_FARBE, TREFFER_FARBE } from "./filter/use-baum-filter-karte";

const GRUEN = "#3e6b3f";
const DUNKELGRUEN = "#1f3d2b";

const Punkt: React.FC<{
	art: "baum" | "faellliste" | "ersatz" | "weg" | "filter" | "treffer";
}> = ({ art }) => {
	const stil = {
		baum: { fill: GRUEN, stroke: "none" },
		faellliste: { fill: FAELLLISTE_FARBE, stroke: "none" },
		ersatz: { fill: GRUEN, stroke: DUNKELGRUEN },
		weg: { fill: "#f4eee2", stroke: "#8a8174" },
		filter: { fill: "#CBCBCB", stroke: "none" },
		treffer: { fill: GRUEN, stroke: TREFFER_FARBE },
	}[art];
	return (
		<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
			{(art === "ersatz" || art === "treffer") && (
				<circle
					cx="9"
					cy="9"
					r="8"
					fill="none"
					stroke={stil.stroke}
					strokeWidth={art === "treffer" ? 2 : 1.5}
				/>
			)}
			<circle
				cx="9"
				cy="9"
				r={art === "ersatz" || art === "treffer" ? 5 : 6.5}
				fill={stil.fill}
				stroke={art === "weg" ? stil.stroke : "none"}
				strokeWidth="1.5"
			/>
		</svg>
	);
};

/** Legende der Kartenpunkte im Baumbuch (ersetzt die Gieß-Legende von Gieß den Kiez). */
export const Legende: React.FC = () => {
	const t = useBaumbuchText().legende;
	const [offen, setOffen] = useState(false);
	const eintraege = [
		["baum", t.baum],
		["faellliste", t.faellliste],
		["ersatz", t.ersatz],
		["weg", t.weg],
		["filter", t.filter],
		["treffer", t.treffer],
	] as const;

	return (
		<div className="flex flex-col items-start gap-1">
			{offen && (
				<ul
					id="legende"
					data-testid="legende"
					className="flex flex-col gap-2 border border-bb-linie-dunkel bg-bb-blatt/95 p-4 text-sm text-bb-tinte shadow-[0_2px_0_#d9cfbb]"
				>
					{eintraege.map(([art, text]) => (
						<li key={art} className="flex items-center gap-3">
							<Punkt art={art} />
							{text}
						</li>
					))}
				</ul>
			)}
			<button
				type="button"
				aria-expanded={offen}
				aria-controls="legende"
				onClick={() => setOffen(!offen)}
				title={t.titel}
				aria-label={t.titel}
				className="pointer-events-auto z-10 flex h-[56px] w-[56px] items-center justify-center rounded-full bg-bb-blatt shadow-gdk-hard hover:text-bb-rost"
			>
				{offen ? (
					<svg
						width="20"
						height="20"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						aria-hidden="true"
					>
						<path d="M6 6l12 12M18 6L6 18" />
					</svg>
				) : (
					<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
						<circle cx="9" cy="9" r="5" fill={GRUEN} />
						<circle cx="19" cy="9" r="5" fill={FAELLLISTE_FARBE} />
						<circle
							cx="9"
							cy="19"
							r="5"
							fill="#f4eee2"
							stroke="#8a8174"
							strokeWidth="1.5"
						/>
						<circle cx="19" cy="19" r="3.5" fill={GRUEN} />
						<circle
							cx="19"
							cy="19"
							r="5.5"
							fill="none"
							stroke={DUNKELGRUEN}
							strokeWidth="1.2"
						/>
					</svg>
				)}
			</button>
		</div>
	);
};
