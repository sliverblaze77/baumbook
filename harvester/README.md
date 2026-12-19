# Harvester

Skripte ohne Abhängigkeiten, Node ≥ 22.21 (TypeScript über `--experimental-strip-types`). Alle Pfade gelten vom Repo-Wurzelverzeichnis aus.

| Skript | Zweck |
| --- | --- |
| `src/snapshot.ts` | M0: sichert den aktuellen Kataster-Stand als `data/snapshots/<stichtag>/<gebiet>.geojson.gz` mit Metadaten und SHA-256 |
| `src/export-gdk.ts` | M1: erzeugt aus einem Snapshot die Kartenquelle `app/public/data/trees.geojson` und `api/supabase/seed.sql` für die Gieß-den-Kiez-Tabelle `trees` |

```sh
node --experimental-strip-types harvester/src/snapshot.ts                          # ganz Hamburg
node --experimental-strip-types harvester/src/snapshot.ts --stadtteil Finkenwerder
node --experimental-strip-types harvester/src/export-gdk.ts data/snapshots/2026-01-01/finkenwerder.geojson.gz
```

Hinter einem HTTP-Proxy `NODE_USE_ENV_PROXY=1` setzen, sonst ignoriert Nodes `fetch` die Proxy-Variablen.
