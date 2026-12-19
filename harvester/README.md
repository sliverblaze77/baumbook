# Harvester

Skripte ohne Abhängigkeiten, Node ≥ 22.21 (TypeScript über `--experimental-strip-types`). Alle Pfade gelten vom Repo-Wurzelverzeichnis aus.

| Skript | Zweck |
| --- | --- |
| `src/snapshot.ts` | M0: sichert den aktuellen Kataster-Stand als `data/snapshots/<stichtag>/<gebiet>.geojson.gz` mit Metadaten und SHA-256 |
| `src/import.ts` | M2: importiert einen Snapshot ins Datenmodell (`kataster_snapshot`, `kataster_tree_version`, `site`, `tree`) und vergleicht ihn mit dem vorigen Stand (M5: `kataster_staende_vergleichen`). Braucht `SUPABASE_URL` und `SUPABASE_SERVICE_ROLE_KEY`. Ohne `--stadtteil` für alle Stadtteile, je Stadtteil ein Aufruf. Wiederholbar. |
| `src/faellliste.ts` | M4: liest Fälllisten (Text aus `pdftotext -layout`) und ordnet ihre Zeilen Straßenbäumen zu. Regeln im Kopf der Datei. |
| `src/faellliste-import.ts` | M4: importiert alle Listen aus `data/faelllisten/listen.json` samt Zuordnung (`felling_list`, `felling_list_entry`, `felling_match`). Nach `import.ts` ausführen. Vorhandene Listen werden übersprungen, `--ersetzen` liest sie neu ein. Händische Zuordnungen stehen in `data/faelllisten/manuelle-zuordnungen.json`. |
| `src/export-karte.ts` | M5: schreibt die Kartenquelle `app/public/data/trees.geojson` aus dem Datenmodell (Sicht `karte_baeume`), mit ehemaligen Bäumen und erkanntem Ersatz. Nach jedem Jahresstand ausführen. |
| `src/kuenstlicher-stand.ts` | M5: erzeugt aus einem Stand einen künstlich veränderten Folgestand zum Testen (4 Bäume weg, 3 neu, davon 2 als Ersatz, 1 Art geändert, 1 verschoben). Nie nach `data/snapshots/` schreiben. |
| `src/export-gdk.ts` | M1: erzeugt aus einem Snapshot die Kartenquelle `app/public/data/trees.geojson` und `api/supabase/seed.sql` für die Gieß-den-Kiez-Tabelle `trees` |

```sh
node --experimental-strip-types harvester/src/snapshot.ts                          # ganz Hamburg
node --experimental-strip-types harvester/src/snapshot.ts --stadtteil Finkenwerder
node --experimental-strip-types harvester/src/import.ts data/snapshots/2026-01-01/hamburg.geojson.gz   # ganz Hamburg, je Stadtteil übernommen
node --experimental-strip-types harvester/src/faellliste-import.ts data/snapshots/2026-01-01/hamburg.geojson.gz
node --experimental-strip-types harvester/src/export-gdk.ts data/snapshots/2026-01-01/finkenwerder.geojson.gz
```

Hinter einem HTTP-Proxy `NODE_USE_ENV_PROXY=1` setzen, sonst ignoriert Nodes `fetch` die Proxy-Variablen.

Neue Fällliste: PDF nach `data/faelllisten/` legen, `pdftotext -layout` daneben speichern, Eintrag in `listen.json` ergänzen, Import erneut starten.
