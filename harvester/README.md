# Harvester

Skripte ohne Abhängigkeiten, Node ≥ 22.21 (TypeScript über `--experimental-strip-types`).

| Skript | Zweck |
| --- | --- |
| `src/snapshot.ts` | M0: sichert den aktuellen Kataster-Stand als `data/snapshots/<stichtag>/<gebiet>.geojson.gz` mit Metadaten und SHA-256 |
| `src/baumbuch.ts` | erzeugt alle Daten der Seite nach `app/public/daten`: Karte, Baumblätter, Baumnummern, Fällliste, Bilanz (JSON und CSV), Stand mit Quellen und Prüfsummen. Gleiche Eingaben ergeben dieselben Dateien. `--pruefen` vergleicht statt zu schreiben. |
| `src/jahresstaende.ts` | M5: vergleicht Jahresstände (verschwunden, Ersatz am selben Standort oder im Umkreis von 20 m, Art geändert, verschoben) und baut den Lebenslauf jedes Baums |
| `src/faellliste.ts` | M4: liest Fälllisten (Text aus `pdftotext -layout`) und ordnet ihre Zeilen Straßenbäumen zu. Regeln im Kopf der Datei. |
| `src/kuenstlicher-stand.ts` | M5: erzeugt aus einem Stand einen künstlich veränderten Folgestand zum Testen. Nie nach `data/snapshots/` schreiben. |

```sh
npm run snapshot                # ganz Hamburg
npm run snapshot:finkenwerder
npm run baumbuch                # Seitendaten schreiben
npm run baumbuch:pruefen        # veröffentlichte Daten gegen die Rohdaten prüfen
npm test
```

Hinter einem HTTP-Proxy `NODE_USE_ENV_PROXY=1` setzen, sonst ignoriert Nodes `fetch` die Proxy-Variablen.

Neue Fällliste: PDF nach `data/faelllisten/` legen, `pdftotext -layout` daneben speichern, Eintrag in `listen.json` ergänzen, `npm run baumbuch`.
