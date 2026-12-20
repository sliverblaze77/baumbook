#!/usr/bin/env python3
"""Baumbuch: Nachrichten an Bäume (F13) und ihre Moderation (F14).

Kleiner Dienst ohne Abhängigkeiten außer der Python-Standardbibliothek (≥ 3.9) und SQLite.
Läuft hinter Caddy auf 127.0.0.1. Caddy schützt /api/moderation/ mit einem Passwort.

Öffentlich
  GET  /api/nachrichten?baum=<baumid>     freigegebene Nachrichten eines Baums
  GET  /api/nachrichten/baeume            Baum-IDs mit mindestens einer freigegebenen Nachricht
  POST /api/nachrichten                   {baum, name, text, website}  → wartet auf Prüfung
  POST /api/nachrichten/<id>/melden       {grund}

Moderation
  GET  /api/moderation?status=pruefung|gemeldet|frei|abgelehnt
  POST /api/moderation/<id>               {aktion: freigeben|ablehnen, grund}

Gespeichert werden Baum, Name, Text, Zeitpunkte und Entscheidungen. Keine IP-Adressen:
das Limit gegen Spam zählt nur im Arbeitsspeicher.

Aufruf
  python3 nachrichten.py                      Dienst starten
  python3 nachrichten.py --sicherung <datei>  Datenbank konsistent kopieren (für cron)

Umgebung
  BAUMBUCH_DB     Pfad der SQLite-Datei (Standard: ./nachrichten.sqlite)
  BAUMBUCH_DATEN  Ordner mit den erzeugten Daten (baum/<id>.json), prüft Baum-IDs
  BAUMBUCH_PORT   Port auf 127.0.0.1 (Standard: 8095)
"""

import json
import os
import re
import sqlite3
import sys
import threading
import time
from collections import defaultdict, deque
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Deque, Dict, List, Optional, Tuple
from urllib.parse import parse_qs, urlparse

MAX_TEXT = 500
MAX_NAME = 60
MAX_GRUND = 300
MAX_BODY = 8 * 1024
LIMIT_JE_ADRESSE = 5  # Nachrichten je Stunde und Absender
LIMIT_GESAMT = 60  # Nachrichten je Stunde insgesamt
STUNDE = 3600

SCHEMA = """
create table if not exists nachricht (
  id integer primary key,
  baumid integer not null,
  name text not null,
  text text not null,
  status text not null default 'pruefung' check (status in ('pruefung', 'frei', 'abgelehnt')),
  erstellt text not null,
  entschieden text,
  grund text,
  meldungen integer not null default 0,
  meldegruende text not null default '[]'
);
create index if not exists nachricht_baum on nachricht (baumid, status);
create index if not exists nachricht_status on nachricht (status, erstellt);
"""

STEUERZEICHEN = re.compile(r"[\x00-\x08\x0b-\x1f\x7f]")


def jetzt() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def bereinigen(wert: object, laenge: int, zeilen: bool = True) -> Optional[str]:
    """Kürzt Leerraum, entfernt Steuerzeichen; None, wenn leer oder zu lang."""
    if not isinstance(wert, str):
        return None
    text = STEUERZEICHEN.sub("", wert.replace("\r\n", "\n")).strip()
    if not zeilen:
        text = " ".join(text.split())
    if not text or len(text) > laenge:
        return None
    return text


class Limit:
    """Zählt Ereignisse je Schlüssel in einem gleitenden Fenster."""

    def __init__(self, je_schluessel: int, gesamt: int, fenster: int = STUNDE) -> None:
        self.je_schluessel = je_schluessel
        self.gesamt = gesamt
        self.fenster = fenster
        self.zeiten: Dict[str, Deque[float]] = defaultdict(deque)
        self.alle: Deque[float] = deque()
        self.sperre = threading.Lock()

    def erlaubt(self, schluessel: str, zeit: Optional[float] = None) -> bool:
        t = time.monotonic() if zeit is None else zeit
        with self.sperre:
            for q in (self.zeiten[schluessel], self.alle):
                while q and q[0] <= t - self.fenster:
                    q.popleft()
            if len(self.zeiten[schluessel]) >= self.je_schluessel or len(self.alle) >= self.gesamt:
                return False
            self.zeiten[schluessel].append(t)
            self.alle.append(t)
            # Alte Schlüssel vergessen
            if len(self.zeiten) > 10000:
                for k in [k for k, q in self.zeiten.items() if not q]:
                    del self.zeiten[k]
            return True


class Speicher:
    def __init__(self, pfad: str, daten: Optional[str] = None) -> None:
        self.pfad = pfad
        self.daten = Path(daten) if daten else None
        self.sperre = threading.Lock()
        self.db = sqlite3.connect(pfad, check_same_thread=False)
        self.db.row_factory = sqlite3.Row
        self.db.execute("pragma journal_mode = wal")
        self.db.executescript(SCHEMA)

    # ------------------------------------------------------------ Bäume

    def blatt(self, baumid: int) -> Optional[dict]:
        if not self.daten:
            return None
        datei = self.daten / "baum" / f"{baumid}.json"
        if not datei.is_file():
            return None
        return json.loads(datei.read_text("utf-8"))

    def baum_bekannt(self, baumid: int) -> bool:
        return self.daten is None or (self.daten / "baum" / f"{baumid}.json").is_file()

    # ------------------------------------------------------------ öffentlich

    def freigegeben(self, baumid: int) -> List[dict]:
        with self.sperre:
            zeilen = self.db.execute(
                "select id, baumid, name, text, erstellt from nachricht"
                " where baumid = ? and status = 'frei' order by erstellt desc, id desc",
                (baumid,),
            ).fetchall()
        return [dict(z) for z in zeilen]

    def baeume_mit_nachrichten(self) -> List[int]:
        with self.sperre:
            zeilen = self.db.execute(
                "select distinct baumid from nachricht where status = 'frei' order by baumid"
            ).fetchall()
        return [z[0] for z in zeilen]

    def anpinnen(self, baumid: int, name: str, text: str) -> int:
        with self.sperre, self.db:
            cur = self.db.execute(
                "insert into nachricht (baumid, name, text, erstellt) values (?, ?, ?, ?)",
                (baumid, name, text, jetzt()),
            )
            return int(cur.lastrowid)

    def melden(self, nid: int, grund: Optional[str]) -> bool:
        with self.sperre, self.db:
            zeile = self.db.execute(
                "select meldegruende from nachricht where id = ? and status = 'frei'", (nid,)
            ).fetchone()
            if not zeile:
                return False
            gruende = json.loads(zeile[0])
            if grund and len(gruende) < 20:
                gruende.append(grund)
            self.db.execute(
                "update nachricht set meldungen = meldungen + 1, meldegruende = ? where id = ?",
                (json.dumps(gruende, ensure_ascii=False), nid),
            )
            return True

    # ------------------------------------------------------------ Moderation

    def liste(self, status: str) -> List[dict]:
        bedingung = {
            "pruefung": "status = 'pruefung'",
            "gemeldet": "status = 'frei' and meldungen > 0",
            "frei": "status = 'frei'",
            "abgelehnt": "status = 'abgelehnt'",
        }[status]
        reihenfolge = "erstellt asc" if status == "pruefung" else "coalesce(entschieden, erstellt) desc"
        with self.sperre:
            zeilen = self.db.execute(
                f"select * from nachricht where {bedingung} order by {reihenfolge}, id limit 500"
            ).fetchall()
        ergebnis = []
        for z in zeilen:
            e = dict(z)
            e["meldegruende"] = json.loads(e["meldegruende"])
            b = self.blatt(e["baumid"]) or {}
            e["baumnummer"] = b.get("baumnummer")
            e["art_deutsch"] = b.get("art_deutsch")
            e["strasse"] = b.get("strasse")
            ergebnis.append(e)
        return ergebnis

    def entscheiden(self, nid: int, aktion: str, grund: Optional[str]) -> bool:
        status = {"freigeben": "frei", "ablehnen": "abgelehnt"}[aktion]
        with self.sperre, self.db:
            # Freigeben setzt Meldungen zurück: die Nachricht wurde erneut geprüft
            cur = self.db.execute(
                "update nachricht set status = ?, entschieden = ?, grund = ?,"
                " meldungen = case when ? = 'frei' then 0 else meldungen end where id = ?",
                (status, jetzt(), grund, status, nid),
            )
            return cur.rowcount == 1

    def sichern(self, ziel: str) -> None:
        with self.sperre:
            kopie = sqlite3.connect(ziel)
            with kopie:
                self.db.backup(kopie)
            kopie.close()


# ---------------------------------------------------------------- HTTP


def handler_fuer(speicher: Speicher, limit: Limit, melde_limit: Limit):
    class Handler(BaseHTTPRequestHandler):
        server_version = "baumbuch-nachrichten"
        sys_version = ""

        def log_message(self, format: str, *args: object) -> None:  # noqa: A002
            # Ohne Adresse protokollieren
            sys.stderr.write("%s %s\n" % (self.log_date_time_string(), format % args))

        # ------------------------------------------------ Hilfen

        def antworten(self, code: int, daten: object = None) -> None:
            body = json.dumps(daten if daten is not None else {}, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(body)

        def koerper(self) -> Optional[dict]:
            try:
                laenge = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                return None
            if laenge <= 0 or laenge > MAX_BODY:
                return None
            if "application/json" not in (self.headers.get("Content-Type") or ""):
                return None
            try:
                daten = json.loads(self.rfile.read(laenge).decode("utf-8"))
            except (ValueError, UnicodeDecodeError):
                return None
            return daten if isinstance(daten, dict) else None

        def absender(self) -> str:
            # Caddy setzt X-Forwarded-For; der letzte Eintrag stammt von Caddy selbst
            weiter = self.headers.get("X-Forwarded-For")
            if weiter:
                return weiter.split(",")[-1].strip()
            return self.client_address[0]

        def pfad(self) -> Tuple[str, dict]:
            url = urlparse(self.path)
            return url.path.rstrip("/") or "/", parse_qs(url.query)

        # ------------------------------------------------ GET

        def do_GET(self) -> None:  # noqa: N802
            pfad, query = self.pfad()
            if pfad == "/api/nachrichten":
                baum = (query.get("baum") or [""])[0]
                if not baum.isdigit():
                    return self.antworten(400, {"fehler": "baum"})
                return self.antworten(200, speicher.freigegeben(int(baum)))
            if pfad == "/api/nachrichten/baeume":
                return self.antworten(200, speicher.baeume_mit_nachrichten())
            if pfad == "/api/moderation":
                status = (query.get("status") or ["pruefung"])[0]
                if status not in ("pruefung", "gemeldet", "frei", "abgelehnt"):
                    return self.antworten(400, {"fehler": "status"})
                return self.antworten(200, speicher.liste(status))
            if pfad == "/api/gesund":
                return self.antworten(200, {"ok": True})
            self.antworten(404, {"fehler": "unbekannt"})

        # ------------------------------------------------ POST

        def do_POST(self) -> None:  # noqa: N802
            pfad, _ = self.pfad()
            daten = self.koerper()
            if daten is None:
                return self.antworten(400, {"fehler": "anfrage"})

            if pfad == "/api/nachrichten":
                return self.anpinnen(daten)

            treffer = re.fullmatch(r"/api/nachrichten/(\d+)/melden", pfad)
            if treffer:
                if not melde_limit.erlaubt(self.absender()):
                    return self.antworten(429, {"fehler": "limit"})
                grund = bereinigen(daten.get("grund"), MAX_GRUND, zeilen=False)
                ok = speicher.melden(int(treffer.group(1)), grund)
                return self.antworten(200 if ok else 404, {"ok": ok})

            treffer = re.fullmatch(r"/api/moderation/(\d+)", pfad)
            if treffer:
                aktion = daten.get("aktion")
                if aktion not in ("freigeben", "ablehnen"):
                    return self.antworten(400, {"fehler": "aktion"})
                grund = bereinigen(daten.get("grund"), MAX_GRUND, zeilen=False)
                ok = speicher.entscheiden(int(treffer.group(1)), aktion, grund)
                return self.antworten(200 if ok else 404, {"ok": ok})

            self.antworten(404, {"fehler": "unbekannt"})

        def anpinnen(self, daten: dict) -> None:
            # Honigtopf: Menschen sehen dieses Feld nicht. Bots bekommen dieselbe Antwort.
            if daten.get("website"):
                return self.antworten(202, {"status": "pruefung"})
            baum = daten.get("baum")
            if isinstance(baum, str) and baum.isdigit():
                baum = int(baum)
            if not isinstance(baum, int) or isinstance(baum, bool) or not speicher.baum_bekannt(baum):
                return self.antworten(400, {"fehler": "baum"})
            name = bereinigen(daten.get("name"), MAX_NAME, zeilen=False)
            if not name:
                return self.antworten(400, {"fehler": "name"})
            text = bereinigen(daten.get("text"), MAX_TEXT)
            if not text:
                return self.antworten(400, {"fehler": "text"})
            if not limit.erlaubt(self.absender()):
                return self.antworten(429, {"fehler": "limit"})
            nid = speicher.anpinnen(baum, name, text)
            self.antworten(202, {"id": nid, "status": "pruefung"})

    return Handler


def server(speicher: Speicher, port: int) -> ThreadingHTTPServer:
    handler = handler_fuer(
        speicher,
        Limit(LIMIT_JE_ADRESSE, LIMIT_GESAMT),
        Limit(20, 200),
    )
    return ThreadingHTTPServer(("127.0.0.1", port), handler)


def main(argv: List[str]) -> int:
    db = os.environ.get("BAUMBUCH_DB", "nachrichten.sqlite")
    daten = os.environ.get("BAUMBUCH_DATEN") or None
    speicher = Speicher(db, daten)
    if len(argv) == 3 and argv[1] == "--sicherung":
        speicher.sichern(argv[2])
        return 0
    port = int(os.environ.get("BAUMBUCH_PORT", "8095"))
    httpd = server(speicher, port)
    sys.stderr.write(f"Baumbuch-Nachrichten auf 127.0.0.1:{port}, Datenbank {db}\n")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
