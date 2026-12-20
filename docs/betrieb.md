# Betrieb auf dem VPS

Das Baumbuch läuft auf dem VPS neben finkenwerder-zaehlt.de. Es braucht keine Datenbank außer einer SQLite-Datei für Nachrichten.

| Teil | Ort auf dem VPS | Aufgabe |
| --- | --- | --- |
| Oberfläche und Daten | `/opt/baumbuch/site` | statische Dateien, Caddy liefert sie aus |
| Nachrichtendienst | `/opt/baumbuch/dienst/nachrichten.py` | Python 3.9 (Standardbibliothek), Port 8095 nur lokal |
| Nachrichten | `/opt/baumbuch/nachrichten/nachrichten.sqlite` | einzige veränderliche Datei |
| Sicherungen | `/opt/baumbuch/backups` | nächtlich, 30 Tage |

Speicherbedarf: unter 30 MB Arbeitsspeicher für den Dienst, rund 10 MB Platte für die Seite.

## Einmalig einrichten

1. DNS: A-Record `baumbuch` → `212.227.12.116`.
2. Ordner anlegen und Dateien hochladen, vom Mac aus: `betrieb/ausrollen.sh` (Schritt 4 meldet Fehler, bis Caddy eingerichtet ist).
3. Auf dem VPS (braucht sudo):

```sh
# Dienst
sudo cp ~/baumbuch-nachrichten.service /etc/systemd/system/   # vorher per scp aus betrieb/ hochladen
sudo systemctl daemon-reload && sudo systemctl enable --now baumbuch-nachrichten
curl -s 127.0.0.1:8095/api/gesund

# SELinux: Caddy darf die Seite lesen
sudo semanage fcontext -a -t httpd_sys_content_t "/opt/baumbuch/site(/.*)?"
sudo restorecon -R /opt/baumbuch/site

# Caddy: Passwort für die Moderation erzeugen und in baumbuch.caddy eintragen
caddy hash-password
sudo cp ~/baumbuch.caddy /etc/caddy/baumbuch.caddy
# im Caddyfile ergänzen, falls nicht schon *.caddy importiert wird: import baumbuch.caddy
sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy

# Sicherung (als hadag, ohne sudo)
(crontab -l; echo "15 3 * * * /opt/baumbuch/dienst/sicherung.sh") | crontab -
```

## Ausrollen

Vom Mac im Repo: `betrieb/ausrollen.sh`. Das Skript prüft die Daten gegen die Rohdaten, baut die Oberfläche und lädt sie hoch. Der Mapbox-Token steht in `app/.env.production.local` (nie committen):

```
VITE_MAPBOX_API_KEY=pk.…
```

Hat sich `dienst/nachrichten.py` geändert: `sudo systemctl restart baumbuch-nachrichten`.

## Neuer Jahresstand

1. `cd harvester && npm run snapshot` sichert den Stand nach `data/snapshots/<stichtag>/`.
2. `npm run baumbuch` schreibt alle Dateien nach `app/public/daten`.
3. Pull Request. GitHub Actions rechnet nach. Nach dem Merge ausrollen.

## Moderation

`https://baumbuch.finkenwerder-zaehlt.de/moderation`, Benutzer `moderation`, Passwort wie in Caddy hinterlegt. Ziel: neue Nachrichten innerhalb von 48 Stunden prüfen.
