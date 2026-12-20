#!/bin/sh
# Baumbuch vom Mac auf den VPS ausrollen. Aufruf im Repo: betrieb/ausrollen.sh
# Braucht app/.env.production.local mit VITE_MAPBOX_API_KEY (wird nicht committet).
set -eu
ZIEL="${ZIEL:-hadag@212.227.12.116}"
cd "$(dirname "$0")/.."

echo "1/4 Daten mit den Rohdaten abgleichen"
(cd harvester && npm run -s baumbuch:pruefen)

echo "2/4 Oberfläche bauen"
(cd app && npm ci --silent && npm run build)

echo "3/4 Hochladen"
ssh "$ZIEL" 'mkdir -p /opt/baumbuch/site /opt/baumbuch/dienst /opt/baumbuch/nachrichten'
rsync -az --delete app/dist/ "$ZIEL:/opt/baumbuch/site/"
rsync -az dienst/nachrichten.py betrieb/sicherung.sh "$ZIEL:/opt/baumbuch/dienst/"

echo "4/4 Prüfen"
curl -fsS https://baumbuch.finkenwerder-zaehlt.de/daten/stand.json >/dev/null && echo "Seite antwortet."
curl -fsS https://baumbuch.finkenwerder-zaehlt.de/api/gesund >/dev/null && echo "Nachrichtendienst antwortet."
echo "Hat sich dienst/nachrichten.py geändert: ssh $ZIEL sudo systemctl restart baumbuch-nachrichten"
