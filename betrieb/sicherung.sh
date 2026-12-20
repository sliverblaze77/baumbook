#!/bin/sh
# Nächtliche Sicherung der Nachrichten. Crontab von hadag:
#   15 3 * * * /opt/baumbuch/dienst/sicherung.sh
set -eu
cd /opt/baumbuch
mkdir -p backups
BAUMBUCH_DB=nachrichten/nachrichten.sqlite \
	/usr/bin/python3 dienst/nachrichten.py --sicherung "backups/nachrichten-$(date +%F).sqlite"
find backups -name 'nachrichten-*.sqlite' -mtime +30 -delete
