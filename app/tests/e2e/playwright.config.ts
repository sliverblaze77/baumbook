import { defineConfig, devices } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Baumbuch: Ende-zu-Ende-Tests gegen den gebauten Stand (vite preview) und den echten
 * Nachrichtendienst mit frischer SQLite-Datei. Ohne Mapbox: einfarbiger Kartenstil.
 */
const port = 4173;
const dienstPort = 8095;
const db = join(
	mkdtempSync(join(tmpdir(), "baumbuch-e2e-")),
	"nachrichten.sqlite",
);
const basis = `http://localhost:${port}`;
const app = resolve(fileURLToPath(new URL("../..", import.meta.url)));

export default defineConfig({
	testDir: "./",
	fullyParallel: false,
	workers: 1,
	forbidOnly: !!process.env.CI,
	retries: 0,
	reporter: [["list"]],
	use: {
		baseURL: basis,
		trace: "off",
		launchOptions: process.env.PW_CHROMIUM_PATH
			? { executablePath: process.env.PW_CHROMIUM_PATH }
			: {},
	},
	timeout: 30_000,
	expect: { timeout: 10_000 },
	projects: [
		{ name: "chromium", use: { ...devices["Desktop Chrome"] } },
		{ name: "handy", use: { ...devices["Pixel 5"] } },
	],
	webServer: [
		{
			command: "python3 ../dienst/nachrichten.py",
			cwd: app,
			url: `http://127.0.0.1:${dienstPort}/api/gesund`,
			env: {
				BAUMBUCH_DB: db,
				BAUMBUCH_DATEN: "public/daten",
				BAUMBUCH_PORT: String(dienstPort),
			},
			reuseExistingServer: false,
		},
		{
			command: `npm run build && npm run preview -- --port ${port} --strictPort`,
			cwd: app,
			url: basis,
			env: {
				VITE_MAPBOX_STYLE_URL: `${basis}/dev-style.json`,
				VITE_MAPBOX_API_KEY: "pk.test",
				VITE_MATOMO_URL: "",
			},
			reuseExistingServer: !process.env.CI,
			timeout: 180_000,
		},
	],
});
