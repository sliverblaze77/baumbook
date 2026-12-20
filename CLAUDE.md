# Baumbuch Finkenwerder

Konzept: [docs/konzept.md](docs/konzept.md). Funktions-IDs (F1–F14) und Meilensteine (M0–M7) von dort in Issues, Commits und Tests verwenden.

## Aufbau

Seit 20.12.2026 ohne Supabase: Daten als Dateien, ein kleiner Dienst nur für Nachrichten. Betrieb: [docs/betrieb.md](docs/betrieb.md).

- `app/` – Frontend, übernommen aus [giessdenkiez-de](https://github.com/technologiestiftung/giessdenkiez-de) (MIT). React 19, Vite, TypeScript, Tailwind, Zustand, mapbox-gl. Anmeldung, Profil, Statistik und Gießen sind entfernt.
- `app/src/baumbuch/` – eigene Oberfläche: Baumblatt, angepinnte Nachrichten, Fällliste, Moderation, „So rechnen wir“ (`/methodik`), Adresse `/baum/<baumnummer>`. Texte in `i18n.ts`, `titelblatt-text.ts`, `info-text.ts`, `methodik/methodik-text.ts`. Datenzugriff: `daten.ts` (Dateien), `nachrichten-api.ts` (Dienst).
- `app/public/daten/` – erzeugte Daten (Karte, Baumblätter, Fällliste, Bilanz, Stand). Nie von Hand ändern, nur mit `npm run baumbuch`.
- `harvester/` – Skripte ohne Abhängigkeiten: Kataster sichern (`snapshot.ts`), alle Seitendaten erzeugen (`baumbuch.ts`), Jahresvergleich (`jahresstaende.ts`), Fälllisten zuordnen (`faellliste.ts`).
- `dienst/nachrichten.py` – Nachrichten (F13) und Moderation (F14), Python-Standardbibliothek und SQLite.
- `betrieb/` – Caddy-Block, systemd-Unit, Sicherung, Abholskript für den VPS (`abholen.sh`, holt den von Actions gebauten Branch `ausgeliefert`), Notweg `ausrollen.sh`.
- `data/snapshots/<stichtag>/` – gesicherte Jahresstände des Straßenbaumkatasters. Niemals ändern, nur neue Stände hinzufügen.
- `data/faelllisten/` – Fälllisten (PDF und Text), `listen.json`, händische Zuordnungen mit Begründung in `manuelle-zuordnungen.json` (`baumnummer: null` heißt „kein Baum“).
- Herkunft der übernommenen Stände: [UPSTREAM.md](UPSTREAM.md).

## Konventionen

- TypeScript strict. Tests: Vitest (Unit, `npm run test:unit`), Playwright (E2E, `npm run test:e2e`), Harvester `node:test` (`npm test`), Dienst `python3 -m unittest` in `dienst/`.
- UI-Texte auf Deutsch über `app/src/i18n` bzw. `app/src/baumbuch/i18n.ts` (de/en), nie hart im Code.
- Upstream-Kompatibilität erhalten: Eigenes als neue Module, Änderungen an Upstream-Dateien klein halten und mit `// Baumbuch:` kommentieren.
- Ein Branch und ein Pull Request pro Meilenstein; Akzeptanzkriterien aus der Funktionstabelle als Testfälle.
- Nachvollziehbarkeit: gleiche Eingaben ergeben dieselben Dateien. `npm run baumbuch:pruefen` (GitHub Actions) bricht ab, wenn `app/public/daten` nicht zu den Rohdaten passt.
- Gestaltung: Entwurf „Herbarium“ (cremefarbenes Papier, Fraunces + Inter, dunkles Grün #1f3d2b, Rostrot #8a3b12). Statt „Zustand melden“ gibt es „Nachricht an den Baum pinnen“ (moderierte Nachrichten, ohne Konto).
- Ziel-Adresse: https://baumbuch.finkenwerder-zaehlt.de

## Lokal starten

```sh
cd harvester && npm run baumbuch                 # Daten nach app/public/daten (rund 3 Sekunden)
cd dienst && python3 nachrichten.py              # Nachrichten auf 127.0.0.1:8095, SQLite im aktuellen Ordner
cd app && npm ci && cp .env.sample .env && npm run dev   # Vite leitet /api an den Dienst weiter
```

Ohne Mapbox-Token: `VITE_MAPBOX_STYLE_URL=http://localhost:5173/dev-style.json` und einen beliebigen `VITE_MAPBOX_API_KEY` setzen. Dann erscheinen die Bäume auf einfarbigem Grund.

Moderation lokal: `/moderation` aufrufen (ohne Passwort, das setzt erst Caddy).

Jahresstände (M5): `baumbuch.ts` vergleicht jeden Stand mit dem vorigen (verschwunden, Ersatz am selben Standort oder im Umkreis von 20 m, Art geändert, verschoben). Testen mit einem künstlichen Stand 2027:

```sh
node --experimental-strip-types harvester/src/kuenstlicher-stand.ts data/snapshots/2026-01-01/finkenwerder.geojson.gz /tmp/stand-2027
cd harvester && npm run baumbuch -- --stand /tmp/stand-2027/finkenwerder.geojson.gz --ziel /tmp/daten-2027
```

Zum Ansehen `/tmp/daten-2027` nach `app/public/daten` kopieren. `npm run baumbuch` stellt danach den echten Stand wieder her.

Fälllisten (M4, F4–F6): neue Liste als PDF und Text nach `data/faelllisten/`, Eintrag in `listen.json`, dann `npm run baumbuch`. Regeln der Zuordnung in `harvester/src/faellliste.ts`, Abnahme gegen `harvester/test/fixtures/bilanz-vorarbeit.tsv`.

Filter (F2) stehen im URL-Hash, z. B. `/map#gattung=Linde&stu=150-400`. Logik in `app/src/baumbuch/filter/filter-logik.ts`.

E2E lokal mit vorinstalliertem Chromium: `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome npm run test:e2e -- --project=chromium`.
