# Baumbook Finkenwerder

Konzept: [docs/konzept.md](docs/konzept.md). Betrieb: [docs/veroeffentlichung.md](docs/veroeffentlichung.md). Funktions-IDs (F1–F14) und Meilensteine (M0–M7) von dort in Issues, Commits und Tests verwenden.

## Aufbau

- `app/` – Frontend, übernommen aus [giessdenkiez-de](https://github.com/technologiestiftung/giessdenkiez-de) (MIT). React 19, Vite, TypeScript, Tailwind, Zustand, mapbox-gl.
- `api/` – Supabase (Migrationen, Edge Functions), übernommen aus [giessdenkiez-de-postgres-api](https://github.com/technologiestiftung/giessdenkiez-de-postgres-api) (MIT).
- `app/src/baumbook/` – eigene Oberfläche: Baumblatt, angepinnte Nachrichten, Titelblatt, Adresse `/baum/<baumnummer>`. Texte dort in `i18n.ts` und `titelblatt-text.ts`.
- `harvester/` – eigene Skripte für Kataster-Snapshots und Importe.
- `data/snapshots/<stichtag>/` – gesicherte Jahresstände des Straßenbaumkatasters. Niemals ändern, nur neue Stände hinzufügen.
- Herkunft der übernommenen Stände: [UPSTREAM.md](UPSTREAM.md).

## Konventionen

- TypeScript strict. Tests wie im Upstream: Vitest (Unit), Playwright (E2E), im Backend Jest.
- UI-Texte auf Deutsch über `app/src/i18n` (de/en), nie hart im Code.
- Upstream-Kompatibilität erhalten: Eigenes als neue Module, Änderungen an Upstream-Dateien klein halten und mit `// Baumbook:` kommentieren.
- Ein Branch und ein Pull Request pro Meilenstein; Akzeptanzkriterien aus der Funktionstabelle als Testfälle.
- Gestaltung: Entwurf „Herbarium“ (cremefarbenes Papier, Fraunces + Inter, dunkles Grün #1f3d2b, Rostrot #8a3b12). Statt „Zustand melden“ gibt es „Nachricht an den Baum pinnen“ (moderierte Kommentare).
- Ziel-Adresse: https://baumbook.finkenwerder-zaehlt.de

## Lokal starten

```sh
cd api && npm ci && npx supabase@2 start        # Datenbank mit 1.609 Finkenwerder-Bäumen aus supabase/seed.sql
cd app && npm ci && cp .env.sample .env          # VITE_SUPABASE_URL und VITE_SUPABASE_ANON_KEY aus `npx supabase@2 status` eintragen
npm run dev
```

Datenmodell (M2) füllen, nach jedem `supabase db reset`:

```sh
SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node --experimental-strip-types harvester/src/import.ts data/snapshots/2026-01-01/hamburg.geojson.gz
```

Das importiert alle 229.876 Bäume Hamburgs (rund 45 Sekunden), damit das Baumbook später auf ganz Hamburg wachsen kann. Die Oberfläche zeigt im Piloten nur Finkenwerder. Mit `--stadtteil Finkenwerder` werden nur dort Standorte und Bäume abgeleitet.

Fälllisten (M4, F4–F6) danach einlesen und zuordnen:

```sh
SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node --experimental-strip-types harvester/src/faellliste-import.ts data/snapshots/2026-01-01/hamburg.geojson.gz
```

Regeln der Zuordnung in `harvester/src/faellliste.ts`, Abnahme gegen `harvester/test/fixtures/bilanz-vorarbeit.tsv`. Prüfen von Zuordnungen: Rolle `redaktion` in `user_role`, Seite `/faellliste`.

Jahresstände (M5): `import.ts` vergleicht jeden neuen Stand mit dem vorigen (`kataster_staende_vergleichen`: verschwunden, Ersatz am selben Standort oder im Umkreis von 20 m, Art geändert). Danach die Karte aus der Datenbank schreiben: `node --experimental-strip-types harvester/src/export-karte.ts`. Lokal testen mit einem künstlichen Stand 2027 (danach `supabase db reset`):

```sh
node --experimental-strip-types harvester/src/kuenstlicher-stand.ts data/snapshots/2026-01-01/finkenwerder.geojson.gz /tmp/stand-2027
SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node --experimental-strip-types harvester/src/import.ts /tmp/stand-2027/finkenwerder.geojson.gz --stadtteil Finkenwerder
SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node --experimental-strip-types harvester/src/export-karte.ts --ziel app/public/data/trees.local.geojson
VITE_TREES_GEOJSON_URL=/data/trees.local.geojson npm run dev   # in app/
```

Moderation (F14): Rollen stehen in `user_role`, nicht in `profiles`. Moderator:in anlegen:
`insert into public.user_role (user_id, rolle) values ('<uuid>', 'moderation');` Die Seite `/moderation` erscheint dann im Menü.

Filter (F2) stehen im URL-Hash, z. B. `/map#gattung=Linde&stu=150-400`. Logik in `app/src/baumbook/filter/filter-logik.ts`.

Datenbank-Tests: `cd api && npx supabase@2 test db`. `unique_names.test.sql` aus dem Upstream schlägt schon dort fehl (plant 1 Test, führt keinen aus).

Ohne Mapbox-Token: `VITE_MAPBOX_STYLE_URL=http://localhost:5173/dev-style.json` und einen beliebigen `VITE_MAPBOX_API_KEY` setzen. Dann erscheinen die Bäume auf einfarbigem Grund.

Die Supabase-CLI 3.x lehnt die übernommene `config.toml` ab (`inbucket`), deshalb `supabase@2`.
