"""Tests für den Nachrichtendienst (F13, F14). Aufruf: python3 -m unittest discover dienst"""

import json
import os
import sqlite3
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

import nachrichten as n


class DienstTest(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        daten = Path(self.tmp.name, "daten")
        (daten / "baum").mkdir(parents=True)
        (daten / "baum" / "7.json").write_text(
            json.dumps({"baumnummer": "F1-2-1", "art_deutsch": "Linde", "strasse": "Teststraße"}), "utf-8"
        )
        self.speicher = n.Speicher(os.path.join(self.tmp.name, "n.sqlite"), str(daten))
        self.httpd = n.server(self.speicher, 0)
        self.basis = f"http://127.0.0.1:{self.httpd.server_address[1]}"
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()

    def tearDown(self) -> None:
        self.httpd.shutdown()
        self.httpd.server_close()
        self.speicher.db.close()
        self.tmp.cleanup()

    def anfrage(self, pfad: str, daten: object = None, kopf: dict = None):
        body = None if daten is None else json.dumps(daten).encode()
        headers = {"Content-Type": "application/json", **(kopf or {})}
        req = urllib.request.Request(self.basis + pfad, data=body, headers=headers)
        try:
            with urllib.request.urlopen(req) as r:
                return r.status, json.loads(r.read())
        except urllib.error.HTTPError as e:
            return e.code, json.loads(e.read())

    def pinnen(self, text: str = "Danke für den Schatten", **extra):
        return self.anfrage("/api/nachrichten", {"baum": 7, "name": "Ana", "text": text, **extra})

    def test_f13_nachricht_erscheint_erst_nach_freigabe(self) -> None:
        code, antwort = self.pinnen()
        self.assertEqual((code, antwort["status"]), (202, "pruefung"))
        self.assertEqual(self.anfrage("/api/nachrichten?baum=7")[1], [])

        code, offen = self.anfrage("/api/moderation?status=pruefung")
        self.assertEqual(len(offen), 1)
        self.assertEqual(offen[0]["baumnummer"], "F1-2-1")

        self.assertEqual(self.anfrage(f"/api/moderation/{antwort['id']}", {"aktion": "freigeben"})[0], 200)
        _, liste = self.anfrage("/api/nachrichten?baum=7")
        self.assertEqual([(x["name"], x["text"]) for x in liste], [("Ana", "Danke für den Schatten")])
        self.assertNotIn("status", liste[0])
        self.assertEqual(self.anfrage("/api/nachrichten/baeume")[1], [7])

    def test_f14_ablehnen_mit_grund(self) -> None:
        _, a = self.pinnen()
        self.anfrage(f"/api/moderation/{a['id']}", {"aktion": "ablehnen", "grund": "Werbung"})
        self.assertEqual(self.anfrage("/api/nachrichten?baum=7")[1], [])
        _, abgelehnt = self.anfrage("/api/moderation?status=abgelehnt")
        self.assertEqual(abgelehnt[0]["grund"], "Werbung")
        self.assertEqual(self.anfrage("/api/moderation/999", {"aktion": "freigeben"})[0], 404)
        self.assertEqual(self.anfrage(f"/api/moderation/{a['id']}", {"aktion": "sperren"})[0], 400)

    def test_f14_melden_und_erneut_pruefen(self) -> None:
        _, a = self.pinnen()
        self.assertEqual(self.anfrage(f"/api/nachrichten/{a['id']}/melden", {"grund": "x"})[0], 404, "nur freie")
        self.anfrage(f"/api/moderation/{a['id']}", {"aktion": "freigeben"})
        self.anfrage(f"/api/nachrichten/{a['id']}/melden", {"grund": "beleidigend"})
        _, gemeldet = self.anfrage("/api/moderation?status=gemeldet")
        self.assertEqual((gemeldet[0]["meldungen"], gemeldet[0]["meldegruende"]), (1, ["beleidigend"]))
        self.anfrage(f"/api/moderation/{a['id']}", {"aktion": "freigeben"})
        self.assertEqual(self.anfrage("/api/moderation?status=gemeldet")[1], [])

    def test_eingaben_werden_geprueft(self) -> None:
        self.assertEqual(self.anfrage("/api/nachrichten", {"baum": 8, "name": "A", "text": "x"})[1]["fehler"], "baum")
        self.assertEqual(self.anfrage("/api/nachrichten", {"baum": 7, "name": " ", "text": "x"})[1]["fehler"], "name")
        self.assertEqual(self.pinnen("x" * 501)[1]["fehler"], "text")
        self.assertEqual(self.pinnen("\x00\x07 ")[1]["fehler"], "text")
        self.assertEqual(self.anfrage("/api/nachrichten?baum=abc")[0], 400)
        req = urllib.request.Request(self.basis + "/api/nachrichten", data=b"{}", headers={"Content-Type": "text/plain"})
        with self.assertRaises(urllib.error.HTTPError) as e:
            urllib.request.urlopen(req)
        self.assertEqual(e.exception.code, 400)

    def test_honigtopf_speichert_nichts(self) -> None:
        code, _ = self.pinnen(website="https://spam.example")
        self.assertEqual(code, 202)
        self.assertEqual(self.anfrage("/api/moderation?status=pruefung")[1], [])

    def test_limit_je_absender(self) -> None:
        kopf = {"X-Forwarded-For": "203.0.113.9"}
        for _ in range(n.LIMIT_JE_ADRESSE):
            self.assertEqual(self.anfrage("/api/nachrichten", {"baum": 7, "name": "A", "text": "t"}, kopf)[0], 202)
        self.assertEqual(self.anfrage("/api/nachrichten", {"baum": 7, "name": "A", "text": "t"}, kopf)[0], 429)
        anderer = {"X-Forwarded-For": "203.0.113.10"}
        self.assertEqual(self.anfrage("/api/nachrichten", {"baum": 7, "name": "A", "text": "t"}, anderer)[0], 202)

    def test_keine_adressen_gespeichert(self) -> None:
        self.pinnen()
        spalten = [r[1] for r in self.speicher.db.execute("pragma table_info(nachricht)")]
        self.assertFalse(any("ip" in s or "adresse" in s for s in spalten))

    def test_sicherung(self) -> None:
        self.pinnen()
        ziel = os.path.join(self.tmp.name, "kopie.sqlite")
        self.speicher.sichern(ziel)
        kopie = sqlite3.connect(ziel)
        self.assertEqual(kopie.execute("select count(*) from nachricht").fetchone()[0], 1)
        kopie.close()


class LimitTest(unittest.TestCase):
    def test_fenster_gleitet(self) -> None:
        limit = n.Limit(2, 100, fenster=10)
        self.assertTrue(limit.erlaubt("a", 0))
        self.assertTrue(limit.erlaubt("a", 1))
        self.assertFalse(limit.erlaubt("a", 5))
        self.assertTrue(limit.erlaubt("a", 10.5))

    def test_gesamtlimit(self) -> None:
        limit = n.Limit(5, 2, fenster=10)
        self.assertTrue(limit.erlaubt("a", 0))
        self.assertTrue(limit.erlaubt("b", 0))
        self.assertFalse(limit.erlaubt("c", 0))


if __name__ == "__main__":
    unittest.main()
