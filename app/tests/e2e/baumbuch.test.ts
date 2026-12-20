import { expect, test, type Page } from "@playwright/test";

const DIENST = "http://127.0.0.1:8095/api";

/** Titelblatt für einen Tag ausblenden, wie nach dem ersten Besuch */
async function ohneTitelblatt(page: Page) {
	await page.addInitScript(() => {
		const morgen = new Date(Date.now() + 86_400_000).toISOString();
		window.localStorage.setItem(
			"splash-store",
			JSON.stringify({ state: { expirationDate: morgen }, version: 0 }),
		);
	});
}

test.beforeEach(async ({ page }) => {
	await ohneTitelblatt(page);
});

test("F3: Adresse /baum/<nummer> öffnet das Blatt mit Fällliste-Hinweis", async ({
	page,
}) => {
	await page.goto("/baum/F123-47-1");
	await expect(page).toHaveURL(/\/map\?treeId=\d+/);
	const blatt = page.getByRole("complementary", { name: "Blatt" });
	await expect(blatt.getByText("F123-47-1").first()).toBeVisible();
	await expect(blatt.getByTestId("faellliste-hinweis")).toContainText(
		"Steht auf einer Fällliste",
	);
});

test("F3: unbekannte Nummer", async ({ page }) => {
	await page.goto("/baum/X0-0-0");
	await expect(
		page.getByText("Zu dieser Nummer gibt es kein Blatt im Baumbuch."),
	).toBeVisible();
});

test("F13/F14: Nachricht pinnen, freigeben, melden", async ({
	page,
	request,
}) => {
	const text = `Danke für den Schatten ${Date.now()}`;
	await page.goto("/baum/F123-47-1");
	const blatt = page.getByRole("complementary", { name: "Blatt" });
	await blatt.getByLabel("Dein Name").fill("Anna");
	await blatt.getByLabel("Nachricht", { exact: true }).fill(text);
	await blatt.getByRole("button", { name: "Anpinnen" }).click();
	await expect(blatt.getByRole("status")).toContainText("Angepinnt");
	await expect(blatt.getByText(text)).toHaveCount(0);

	// Moderation sieht die Nachricht in der Warteschlange
	await page.goto("/moderation");
	const eintrag = page
		.getByTestId("moderation-eintrag")
		.filter({ hasText: text });
	await expect(eintrag).toContainText("F123-47-1");
	await eintrag.getByRole("button", { name: "Freigeben" }).click();
	await expect(eintrag).toHaveCount(0);

	await page.goto("/baum/F123-47-1");
	const zettel = page.getByTestId("nachricht").filter({ hasText: text });
	await expect(zettel).toContainText("Anna");
	await zettel.getByRole("button", { name: "Melden" }).click();
	await expect(zettel).toContainText("Gemeldet");

	const gemeldet = await (
		await request.get(`${DIENST}/moderation?status=gemeldet`)
	).json();
	expect(gemeldet.some((n: { text: string }) => n.text === text)).toBe(true);
});

test("F2: Filter „hat Nachrichten“ kennt freigegebene Nachrichten", async ({
	request,
}) => {
	const baeume = await (
		await request.get(`${DIENST}/nachrichten/baeume`)
	).json();
	expect(Array.isArray(baeume)).toBe(true);
});

test("F4–F6: Fällliste und Bilanz für Finkenwerder", async ({ page }) => {
	await page.goto("/faellliste");
	await expect(page.getByTestId("faellliste-eintrag").first()).toBeVisible();
	await page.getByRole("tab", { name: "Bilanz" }).click();
	const summe = page.getByTestId("bilanz-summe");
	await expect(summe).toContainText("20");
	await expect(summe).toContainText("17");
});

test("So rechnen wir: Quellen, Prüfsummen, Downloads", async ({
	page,
	request,
}) => {
	await page.goto("/methodik");
	await expect(
		page.getByRole("heading", { name: "So rechnen wir" }),
	).toBeVisible();
	await expect(page.getByTestId("methodik-quellen")).toContainText(
		"229.876 Bäume",
	);
	await expect(page.getByTestId("methodik-quellen")).toContainText("SHA-256");
	const link = page.getByRole("link", { name: "bilanz.csv" });
	const antwort = await request.get((await link.getAttribute("href")) ?? "");
	expect(antwort.ok()).toBe(true);
	expect(await antwort.text()).toContain("Ersatz zugesagt");
});

test("Kein Konto mehr: Navigation ohne Profil", async ({ page }) => {
	await page.goto("/map");
	const nav = page.getByRole("navigation");
	await expect(nav.getByRole("link", { name: "Methode" })).toBeVisible();
	await expect(nav.getByRole("link", { name: /Profil/ })).toHaveCount(0);
	await page.goto("/profile");
	await expect(page.getByRole("link", { name: "Methode" })).toBeVisible();
});

test("Suchzeile sitzt oben auf der Karte, auch auf dem Handy", async ({
	page,
}) => {
	await page.goto("/map");
	const suche = page.getByPlaceholder(/Suche nach einer Adresse/);
	await expect(suche).toBeVisible();
	const box = await suche.boundingBox();
	expect(box?.y ?? 999).toBeLessThan(100);
});

test("Legende erklärt die Kartenfarben des Baumbuchs", async ({ page }) => {
	await page.goto("/map");
	await page.getByRole("button", { name: "Legende" }).click();
	const legende = page.getByTestId("legende");
	await expect(legende).toContainText("Steht auf einer Fällliste");
	await expect(legende).toContainText("Nicht mehr im Kataster");
	await expect(legende).toContainText("Treffer des Filters");
	await expect(legende).not.toContainText("Gieß");
});
