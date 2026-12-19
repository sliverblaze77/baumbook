/** Kleine Formatierungen für das Baumblatt, ohne UI-Texte. */

export function formatZahl(
	wert: number | null | undefined,
	einheit: string,
	sprache: string,
): string | null {
	if (wert === null || wert === undefined) {
		return null;
	}
	return `${new Intl.NumberFormat(sprache === "en" ? "en-GB" : "de-DE").format(wert)} ${einheit}`;
}

export function formatStichtag(iso: string, sprache: string): string {
	return new Intl.DateTimeFormat(sprache === "en" ? "en-GB" : "de-DE", {
		day: "numeric",
		month: "long",
		year: "numeric",
	}).format(new Date(`${iso}T00:00:00`));
}

export function formatDatum(iso: string, sprache: string): string {
	return new Intl.DateTimeFormat(sprache === "en" ? "en-GB" : "de-DE", {
		day: "numeric",
		month: "short",
		year: "numeric",
	}).format(new Date(iso));
}

export function blattLink(
	baumnummer: string,
	origin = window.location.origin,
): string {
	return `${origin}/baum/${encodeURIComponent(baumnummer)}`;
}

export function baumnummerAusPfad(pathname: string): string | null {
	const treffer = /^\/baum\/([^/]+)\/?$/.exec(pathname);
	return treffer ? decodeURIComponent(treffer[1]) : null;
}
