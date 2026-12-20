# Baumbuch Finkenwerder

Jeder Straßenbaum in Finkenwerder bekommt eine eigene Seite. Das Baumbuch sichert jeden Jahresstand des Hamburger Straßenbaumkatasters, gleicht die Fälllisten des Bezirks ab und zeigt, ob gefällte Bäume ersetzt werden.

Ziel-Adresse: https://baumbuch.finkenwerder-zaehlt.de

Das Konzept steht in [docs/konzept.md](docs/konzept.md).

## Stand

- **M0 – Daten gesichert:** Kataster-Stand 1.1.2026 für ganz Hamburg (229.876 Bäume) und Finkenwerder (1.609) in `data/snapshots/2026-01-01/`.
- **M1 – Grundgerüst:** Gieß den Kiez übernommen und auf Finkenwerder umgestellt. Lokale Anleitung in [CLAUDE.md](CLAUDE.md).
- **M2–M5:** Baumblatt, Filter, Nachrichten mit Moderation, Fälllisten mit Bilanz, Vergleich der Jahresstände.
- **Ohne Datenbank (20.12.2026):** Ein Skript erzeugt alle Daten als Dateien, GitHub Actions rechnet sie bei jeder Änderung nach. Nur Nachrichten liegen in SQLite. Betrieb: [docs/betrieb.md](docs/betrieb.md). Methode für alle: Seite „So rechnen wir“.

Gieß den Kiez stammt von der Technologiestiftung Berlin / CityLAB (MIT-Lizenz), siehe [UPSTREAM.md](UPSTREAM.md).
