#!/bin/sh
# Baumbuch: holt die von GitHub Actions gebaute Seite vom Branch „ausgeliefert“
# und übernimmt sie, wenn sie neu ist. Läuft als hadag per cron, ohne sudo.
#   */5 * * * * /opt/baumbuch/dienst/abholen.sh >> /opt/baumbuch/abholen.log 2>&1
set -eu
BASIS=/opt/baumbuch
KLON="$BASIS/ausgeliefert"

if [ ! -d "$KLON/.git" ]; then
	echo "Erst einmal klonen, siehe docs/betrieb.md" >&2
	exit 1
fi

cd "$KLON"
alt=$(git rev-parse HEAD)
git fetch -q origin ausgeliefert
git reset -q --hard origin/ausgeliefert
neu=$(git rev-parse HEAD)
[ "$alt" = "$neu" ] && [ "${1:-}" != "--immer" ] && exit 0

rsync -a --delete "$KLON/site/" "$BASIS/site/"
cp "$KLON/dienst/sicherung.sh" "$KLON/dienst/abholen.sh" "$BASIS/dienst/"
if ! cmp -s "$KLON/dienst/nachrichten.py" "$BASIS/dienst/nachrichten.py"; then
	cp "$KLON/dienst/nachrichten.py" "$BASIS/dienst/nachrichten.py"
	echo "$(date -Is) nachrichten.py geändert: sudo systemctl restart baumbuch-nachrichten"
fi
echo "$(date -Is) ausgeliefert: $(cat "$KLON/QUELLE")"
