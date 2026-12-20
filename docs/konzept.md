# Baumbuch Finkenwerder – Konzept für die Umsetzung

Dec 19, 2026 · @GQ

## Ziel und Leitidee

Das Baumbuch gibt jedem Straßenbaum in Finkenwerder eine eigene Seite, merkt sich jeden Jahresstand des Straßenbaumkatasters und macht so Fällungen und Ersatzpflanzungen überprüfbar. Pilot ist Finkenwerder mit 1.609 Straßenbäumen (Kataster-Stand 1.1.2026); Hamburg-weit sind es rund 230.000.

Das Kernproblem: Das Kataster zeigt nur den aktuellen Stand und wird einmal im Jahr aktualisiert. Fälllisten der Bezirke kündigen Fällungen an und versprechen „Ersatzpflanzung ja/nein“, aber niemand prüft systematisch, ob der Ersatz kommt. Das Baumbuch schließt diese Lücke mit drei Bausteinen:

- **Gedächtnis:** jeder Jahresstand wird gespeichert; Unterschiede zwischen zwei Ständen zeigen Fällungen und Neupflanzungen.
- **Abgleich:** Fälllisten werden eingelesen und einzelnen Bäumen zugeordnet; das System prüft, ob gefällt und ob ersetzt wurde.
- **Beteiligung:** Bürger:innen folgen Bäumen, melden den Zustand vor Ort mit Foto und ergänzen Bäume, die nicht im Kataster stehen.

Zielgruppen sind Anwohner:innen, Initiativen und Verbände sowie Mitglieder von Regionalausschuss und Bezirksversammlung, die Auswertungen für ihre Gremienarbeit brauchen.

Technische Basis ist der Open-Source-Code von „Gieß den Kiez“ (Technologiestiftung Berlin / CityLAB, MIT-Lizenz), der bereits eine Baumkarte mit Profilen und Baum-Patenschaften auf Basis eines offenen Katasters bietet.

## Scope des Piloten

Der Pilot deckt den Stadtteil Finkenwerder ab (Kataster-Feld `stadtteil = "Finkenwerder"`); die Architektur muss ohne Umbau auf ganz Hamburg erweiterbar sein. Die Umsetzung erfolgt in drei Phasen, jede für sich nutzbar.

| Phase | Inhalt | Nutzerinhalte |
| --- | --- | --- |
| 1 – Gedächtnis (MVP) | Karte mit Filtern, Baumseiten, Jahresstände, Fällungs-Erkennung, Fälllisten-Abgleich, Bilanz pro Straße | keine (nur lesen) |
| 2 – Beteiligung | Konten, Bäumen folgen, Benachrichtigungen, strukturierte Meldungen, Kommentare, Fotos mit Moderation | ja, moderiert |
| 3 – Erweiterung | von Nutzer:innen erfasste Bäume, Gießen/Patenschaft, Exporte für Gremien, Ausweitung auf weitere Stadtteile | ja, moderiert |

Nicht im Scope: Bäume auf Privatgrund (außer als von Nutzer:innen erfasste Bäume in Phase 3, klar gekennzeichnet), eigene Meldewege an Behörden (stattdessen Verlinkung auf die offiziellen Kanäle), native Apps in den Stores (zunächst installierbare Web-App).

## Funktionen

Jede Funktion ist als User Story mit prüfbaren Akzeptanzkriterien beschrieben; die ID dient als Referenz für Issues und Tests.

| ID | Phase | Als … möchte ich … | Akzeptanzkriterien |
| --- | --- | --- | --- |
| F1 | 1 | Besucher:in: auf einer Karte Bäume in Finkenwerder sehen und antippen | Alle Bäume des aktuellen Stands sichtbar; Antippen öffnet die Baumseite; lädt auf Mobilgerät in < 3 s (4G) |
| F2 | 1 | Besucher:in: nach Baumart, Gattung, Stammumfang, Pflanzjahr, Kronendurchmesser, Status filtern | Filter kombinierbar; Ergebnisanzahl sichtbar; Filter im URL-Hash teilbar |
| F3 | 1 | Besucher:in: eine Baumseite mit allen Katasterdaten und der Historie sehen | Zeigt Baumnummer, Art, Pflanzjahr, Stammumfang je Jahresstand, Status; Historie als Zeitleiste |
| F4 | 1 | Besucher:in: sehen, ob ein Baum auf einer Fällliste steht | Hinweis mit Liste, Fällgrund, zugesagtem Ersatz und Zuordnungsqualität |
| F5 | 1 | Besucher:in: gefällte Bäume und ihren Ersatz sehen | Gefällte Bäume bleiben als „ehemalig“ auf der Karte; Verknüpfung Altbaum → Ersatzbaum, falls erkannt |
| F6 | 1 | Gremienmitglied: eine Bilanz pro Straße und Stadtteil sehen und exportieren | Fällungen, zugesagter Ersatz, erkannter Ersatz, Differenz; Export als CSV |
| F7 | 2 | Nutzer:in: mich mit E-Mail anmelden | Magic Link oder Passwort; keine Klarnamenpflicht; Konto löschbar |
| F8 | 2 | Nutzer:in: einem Baum oder einer Straße folgen | Folgen/Entfolgen mit einem Tipp; Liste meiner gefolgten Bäume |
| F9 | 2 | Nutzer:in: den Zustand vor Ort melden | Feste Werte: steht noch, gefällt, Stumpf, neu gepflanzt, geschädigt; optional Foto; Datum automatisch |
| F10 | 2 | Nutzer:in: kommentieren und Fotos hochladen | Foto durchläuft Prüfung (Abschnitt Moderation) vor Veröffentlichung; Kommentare meldbar |
| F11 | 2 | Nutzer:in: benachrichtigt werden | Bei neuem Foto/Kommentar/Meldung, Fällliste, Verschwinden aus dem Kataster; Einstellungen je Ereignistyp |
| F12 | 3 | Nutzer:in: einen Baum anlegen, der nicht im Kataster steht | Standort per Karte/GPS, Foto Pflicht, Art optional; Dublettenprüfung im Umkreis 5 m; Kennzeichnung „von Nutzer:innen erfasst“ |
| F13 | 3 | Nutzer:in: junge Bäume gießen und das eintragen | Übernahme der Gieß-Funktion aus Gieß den Kiez, beschränkt auf Bäume mit Pflanzjahr ≥ aktuelles Jahr − 5 |
| F14 | 2 | Moderator:in: gemeldete Inhalte prüfen | Warteschlange mit Freigeben/Ablehnen/Sperren; Protokoll jeder Entscheidung |

## Datenquellen

Drei Quellen speisen das System: das Straßenbaumkataster als amtlicher Bestand, die Fälllisten des Bezirks als Ankündigung und die Beiträge der Nutzer:innen als Beobachtung vor Ort.

### Straßenbaumkataster Hamburg

- **Zugang:** OGC API Features, `https://api.hamburg.de/datasets/v1/strassenbaumkataster/collections/strassenbaumkataster_hh/items` – Formate `f=json` (GeoJSON) und `f=fgb` (FlatGeobuf), Filter über Eigenschaften (z. B. `stadtteil=Finkenwerder`, `strasse=…`), Paging mit `limit` (max. 1000 getestet) und `offset`. Zusätzlich WMS/WFS und GML-Download.
- **Umfang:** 229.876 Bäume Hamburg-weit, davon 1.609 in Finkenwerder.
- **Aktualisierung:** einmal jährlich mit Stand 1. Januar. Im Vorjahr gepflanzte Bäume erscheinen erst mit dem nächsten Stand, gefällte verschwinden ebenso erst dann. Die API liefert nur den aktuellen Stand – frühere Stände müssen wir selbst sichern.
- **Felder je Baum:** `baumid` (numerisch), `baumnummer` (z. B. `H287-136-1`), `gattung`/`gattung_latein`/`gattung_deutsch`, `art`/`art_latein`/`art_deutsch`, `sorte…`, `pflanzjahr`, `kronendurchmesser` (m), `stammumfang` (cm), `strasse`, `hausnummer` (Freitext, z. B. `ggü.35`, `g13`, `0`), `ortsteil_nr`, `stadtteil`, `bezirk`, `daten_aus_vorjahr`. Geometrie: MultiPoint (ein Punkt), WGS84; Speicher-CRS EPSG:25832.
- **Baumnummer:** Muster `<Straßenkürzel>-<Standort>-<laufende Nr.>`. Die Endung `-2` steht nach unserer Auswertung für einen Nachfolgebaum am selben Standort (in Finkenwerder: Median-Pflanzjahr 2023 bei `-2`, 1983 bei `-1`). Das ist nicht offiziell bestätigt.
- **Datenqualität:** `pflanzjahr` kann 0 oder leer sein; `hausnummer` ist oft `0`.

### Fälllisten des Bezirksamts Hamburg-Mitte

- PDF-Tabellen je Regionalausschuss/Stadtteil mit Spalten: Nr., Kennung (S = Straßenbaum, G = Grünanlage, I = Spielplatz, A/P = Park, KGV = Kleingartenverein), Straße/Grünanlage, Baumart, Stückzahl, Stammumfang (einzeln, „u.“-Liste oder Spanne), Schadbild/Anlass, Ersatzpflanzung (Freitext: „ja“, „nein, dichter Bestand“, „1 x ja u. 2 x nein“ …).
- Vorliegend: Oktober 2025 (nur Finkenwerder) und Stand 29.09.2026. Nur S-Bäume stehen im Kataster; G/I/A/KGV werden als Listeneinträge ohne Katastergegenstück geführt.
- Import halbautomatisch: PDF-Text extrahieren, Zeilen parsen, Ergebnis vor der Übernahme durch eine Redakteurin prüfen lassen (Tippfehler in Straßennamen sind häufig, z. B. „Wikingerstraße“ statt Wikingstraße).

### Nutzerbeiträge

- Meldungen zum Zustand, Kommentare, Fotos, von Nutzer:innen erfasste Bäume. Sie werden nie mit Katasterdaten vermischt, sondern immer als Beobachtung mit Urheber, Datum und Moderationsstatus gespeichert.

## Datenmodell

Das Modell trennt drei Ebenen: den **Standort** (wo ein Baum steht oder stand), den **Baum** (ein konkretes Exemplar mit Lebenslauf) und die **Katasterversion** (was ein Jahresstand über den Baum sagt). So bleiben Fotos, Kommentare und Follower erhalten, wenn ein Baum gefällt und am selben Standort ersetzt wird. Alle Tabellen liegen in PostgreSQL mit PostGIS (Supabase).

| Tabelle | Zweck | Wichtige Felder |
| --- | --- | --- |
| `kataster_snapshot` | ein gesicherter Jahresstand | `id`, `stichtag` (1.1.JJJJ), `abgerufen_am`, `quelle_url`, `anzahl`, `sha256` der Rohdatei |
| `kataster_tree_version` | Rohzeile eines Baums in einem Stand, unverändert | `snapshot_id`, `baumid`, `baumnummer`, alle Katasterfelder, `geom` (Point, 4326) |
| `site` | Standort | `id`, `geom`, `standort_key` (Straßenkürzel + Standortnr. aus der Baumnummer, z. B. `H287-136`), `strasse`, `hausnummer` |
| `tree` | ein Baum mit Lebenslauf | `id` (uuid), `site_id`, `quelle` (kataster \| nutzer), `baumid`, `baumnummer`, aktuelle Attribute, `status` (aktiv \| verschwunden \| gemeldet\_gefällt \| unbestätigt), `erstmals_im_stand`, `zuletzt_im_stand`, `vorgaenger_id` |
| `felling_list` | eine Fällliste | `id`, `bezirk`, `stand`, `quelle_url`, `pdf_sha256` |
| `felling_list_entry` | eine Zeile der Liste | `list_id`, `stadtteil`, `nr`, `kennung` (S/G/I/A/P/KGV), `strasse_roh`, `baumart_roh`, `stueck`, `stu_roh`, `stu_min`, `stu_max`, `schadbild`, `ersatz_roh`, `ersatz_anzahl_ja` |
| `felling_match` | Zuordnung Listenzeile → Baum | `entry_id`, `tree_id`, `qualitaet` (eindeutig \| wahrscheinlich \| mehrdeutig \| nur\_strasse \| kein\_treffer \| manuell), `geprueft_von`, `geprueft_am` |
| `observation` | Meldung vor Ort | `tree_id`, `user_id`, `typ` (steht \| gefällt \| stumpf \| neu\_gepflanzt \| geschädigt), `beobachtet_am`, `photo_id`, `mod_status` |
| `comment` | Kommentar | `tree_id`, `user_id`, `text`, `mod_status` |
| `photo` | Foto | `tree_id`, `user_id`, `storage_path`, `mod_status` (prüfung \| frei \| abgelehnt), `pruefung` (jsonb mit Scores und Begründung), `gesichter_verpixelt` |
| `follow` | Folgen | `user_id`, `ziel_typ` (tree \| site \| strasse), `ziel_id` |
| `event` | alles, was passiert | `typ`, `tree_id`, `site_id`, `payload`, `created_at` – Quelle für Verlauf und Benachrichtigungen |
| `notification` | Zustellung an Nutzer:innen | `user_id`, `event_id`, `kanal` (push \| mail \| app), `gelesen_am` |
| `report`, `moderation_action` | Meldungen von Inhalten, Protokoll jeder Moderationsentscheidung | Ziel, Grund, Entscheider:in, Zeitpunkt |
| `profile` | Nutzerprofil zu Supabase Auth | Anzeigename, Rolle (nutzer \| moderation \| redaktion \| admin), Benachrichtigungseinstellungen |

Regeln: Katasterzeilen werden nie verändert, nur neue Stände hinzugefügt. Ein Baum, der aus dem Kataster verschwindet, wird nicht gelöscht, sondern bekommt `status = verschwunden` und bleibt mit seiner Seite erreichbar.

## Architektur

Das Baumbuch ist ein Fork von Gieß den Kiez: dessen Frontend und Datenbank-API werden übernommen, Berlin-Spezifisches entfernt und um Jahresstände, Fälllisten, Meldungen und Moderation erweitert.

*Diagram: Alle Quellen laufen über eine Datenbank in Karte und Benachrichtigungen (Architektur · 3 Quellen, 4 Dienste, 1 Datenbank, Web-App)*

Alle Dienste schreiben in dieselbe Datenbank; die Web-App und der Benachrichtigungs-Dienst lesen nur von dort.

### Übernommen aus Gieß den Kiez

| Repository | Inhalt | Verwendung im Baumbuch |
| --- | --- | --- |
| [giessdenkiez-de](https://github.com/technologiestiftung/giessdenkiez-de) | Frontend: React 19, Vite, TypeScript, Tailwind, Zustand, mapbox-gl 3, d3, i18n (de/en) | Basis der App; Karte, Baumdetail, Profil, Auth-Flows, Gießen (Phase 3) |
| [giessdenkiez-de-postgres-api](https://github.com/technologiestiftung/giessdenkiez-de-postgres-api) | Supabase: Postgres-Migrationen, Auth, Edge Functions | Basis des Backends; Schema um die Tabellen aus dem Datenmodell erweitern |
| [giessdenkiez-de-tree-data](https://github.com/technologiestiftung/giessdenkiez-de-tree-data) | Import des Baumkatasters | Vorlage für den Hamburger Kataster-Harvester |
| DWD-Harvester, OSM-Pumpen-Harvester | Regendaten, Wasserpumpen | zunächst nicht; Regendaten ggf. in Phase 3 für die Gieß-Funktion |

### Neu zu bauen

- **Kataster-Harvester** (geplanter Job): lädt den Stand per OGC API, speichert ihn als `kataster_snapshot`, erkennt Veränderungen (Abschnitt Jahresstände) und erzeugt `event`-Einträge.
- **Fälllisten-Import**: PDF hochladen → parsen → Vorschlag für Zuordnungen → Prüfung im Redaktionsbereich → Übernahme.
- **Foto-Prüfung** (Edge Function, ausgelöst beim Upload): GPS-Daten entfernen, Bild klassifizieren, Gesichter erkennen und verpixeln, Ergebnis in `photo.pruefung`.
- **Benachrichtigungs-Dienst**: liest neue `event`-Einträge, ermittelt Follower, verschickt Web Push und E-Mail-Digest.
- **Redaktions- und Moderationsbereich**: geschützte Seiten im Frontend für die Rollen redaktion und moderation.
- **Installierbare Web-App**: Manifest, Service Worker, Web Push.

### Karte und Kacheln

Gieß den Kiez nutzt Mapbox-Tilesets. Für den Piloten (1.609 Bäume) reicht eine GeoJSON-Quelle direkt aus der Datenbank. Für Hamburg-weit (rund 230.000 Bäume) braucht es Vektorkacheln; empfohlen wird ein Wechsel auf MapLibre GL mit selbst erzeugten PMTiles (tippecanoe), um Lizenz- und Nutzungskosten von Mapbox zu vermeiden. Die Entscheidung fällt vor Phase 3.

### Hosting

Supabase Cloud in einer EU-Region oder Supabase selbst gehostet; Frontend als statischer Build (Vercel, Netlify oder eigener Server). Alle personenbezogenen Daten bleiben in der EU.

## Jahresstände und Abgleich

Zwei Algorithmen tragen das Projekt: der Vergleich zweier Jahresstände und die Zuordnung von Fälllisten-Einträgen zu Bäumen. Beide sind in der Vorarbeit mit echten Daten erprobt (Anhang).

### Jahresstand sichern

1. Ab dem 2. Januar wöchentlich prüfen, ob ein neuer Stand online ist: `daten_aus_vorjahr` geändert, Anzahl geändert oder Bäume mit `pflanzjahr` = Vorjahr vorhanden.
2. Wenn neu: alle Bäume des Pilotgebiets (später ganz Hamburg) laden, Rohdatei mit SHA-256 ablegen, Zeilen in `kataster_tree_version` schreiben.
3. **Den aktuellen Stand (1.1.2026) sofort beim Projektstart sichern**, bevor der Stand 1.1.2027 ihn ersetzt.

### Zwei Stände vergleichen

Schlüssel ist `baumid`; `baumnummer` dient als Gegenprüfung.

- **Verschwunden:** im alten Stand, nicht im neuen → `tree.status = verschwunden`, Event `kataster_entfernt`.
- **Neu:** im neuen Stand, nicht im alten → neuer `tree`. Liegt im Umkreis von 20 m ein verschwundener Baum oder hat er denselben `standort_key` (gleiche Baumnummer bis auf die letzte Stelle), wird er als Nachfolger verknüpft (`vorgaenger_id`, gleiche `site`) → Event `ersatz_erkannt`.
- **Verändert:** Attribute geändert (z. B. Stammumfang) → nur neue Version speichern, kein Event. Ausnahme: Art geändert → Event, weil es auf Neupflanzung oder Korrektur hindeutet.
- **Verschoben:** gleiche `baumid`, Position > 5 m versetzt → als Korrektur behandeln, kein Event.

### Fälllisten zuordnen

Für jeden S-Eintrag und jeden darin genannten Stammumfang:

1. Straßennamen normalisieren und mit Katasternamen abgleichen (Tippfehler, “Straße”/”-straße”, “Wikingerstraße” → “Wikingstraße”); unklare Fälle an die Redaktion.
2. Kandidaten: gleiche Straße im Bezirk, gleiche Gattung (Mapping deutsche Namen → `gattung_latein`, z. B. Mehlbeere → Sorbus, Zierkirsche → Prunus, Robinie → Robinia).
3. Bewertung: Abweichung im Stammumfang (≤ 12 cm zulässig) minus Bonus bei passender Hausnummer; jeder Baum wird nur einmal vergeben.
4. Qualität: **eindeutig** (≤ 3 cm und kein gleich guter zweiter Kandidat oder Hausnummer passt), **wahrscheinlich**, **mehrdeutig** (weitere Kandidaten ≤ 3 cm), **nur Straße** (Liste nennt nur eine Spanne für mehrere Bäume), **kein Treffer**.
5. Mehrdeutige und fehlende Zuordnungen prüft die Redaktion; Nutzer:innen können vor Ort die Baumnummer bestätigen.

### Status je Fälllisten-Baum

Aus Zuordnung, Jahresständen und Meldungen ergibt sich ein Status: angekündigt → gefällt (Kataster oder bestätigte Meldung) → Ersatz erkannt / kein Ersatz. „Kein Ersatz“ wird erst nach Ablauf der nächsten Pflanzsaison (Herbst und Frühjahr nach der Fällung) und dem folgenden Jahresstand festgestellt; vorher heißt es „Ersatz offen“.

## Fotos, Moderation und Datenschutz

Ein Foto wird erst sichtbar, wenn es die automatische Prüfung bestanden hat oder von einer Moderatorin freigegeben wurde. Die Automatik entscheidet nur eindeutige Fälle; alles andere geht in die Warteschlange.

### Prüfkette beim Upload

1. **Im Browser:** auf max. 2048 px verkleinern, als JPEG/WebP hochladen; max. 10 MB, nur Bildformate.
2. **Metadaten:** EXIF komplett entfernen, nur das Aufnahmedatum übernehmen. Der Standort kommt aus der Baumseite, nicht aus dem Foto.
3. **Klassifikation** mit einem Bildmodell (z. B. Vision-API eines LLM-Anbieters mit EU-Datenverarbeitung oder ein selbst gehostetes Modell). Abgefragt wird strukturiert: Ist ein Baum das Hauptmotiv? Sind Personen erkennbar? Kfz-Kennzeichen, Hausnummern, Schrift? Anstößige, gewalttätige oder sexuelle Inhalte?
4. **Verpixeln:** erkannte Gesichter und Kennzeichen automatisch unkenntlich machen; das Original wird danach gelöscht.
5. **Entscheidung:**
   - frei: Baum Hauptmotiv, keine Person, unbedenklich
   - abgelehnt: anstößig, kein Baum erkennbar
   - Warteschlange: alles dazwischen, z. B. Person im Hintergrund
6. **Nachträglich:** jedes Foto und jeder Kommentar ist meldbar; ab zwei Meldungen wird es bis zur Prüfung ausgeblendet.

### Weitere Schutzmaßnahmen

- Upload- und Kommentarlimits je Konto und Tag; neue Konten zunächst immer über die Warteschlange.
- Kommentare: Wortfilter plus Meldefunktion; keine Links in Kommentaren neuer Konten.
- Pseudonyme Anzeigenamen; E-Mail-Adressen werden nie angezeigt.

### Datenschutz und Rechte

- Datenschutzerklärung, Impressum, Nutzungsbedingungen; Auftragsverarbeitungsverträge mit Hosting- und Bildprüfungs-Anbieter.
- Datensparsamkeit: kein Tracking, keine Werbung; Statistik nur aggregiert und ohne Cookies.
- Konto löschen entfernt Profil, Folgen und Benachrichtigungen; Beiträge werden wahlweise gelöscht oder anonymisiert.
- Beim Upload räumen Nutzer:innen eine Lizenz zur Veröffentlichung ein (Vorschlag: CC BY 4.0) und bestätigen, dass sie das Foto selbst gemacht haben.
- Kein Foto von Personen: Hinweis vor dem Upload plus automatische Prüfung.

## Benachrichtigungen

Follower werden über Ereignisse an Bäumen, Standorten und Straßen informiert, denen sie folgen; jedes Ereignis entsteht als Eintrag in `event`.

| Ereignis | Auslöser | Standard |
| --- | --- | --- |
| Baum steht auf einer Fällliste | Fälllisten-Import mit Zuordnung eindeutig/wahrscheinlich oder redaktionell bestätigt | sofort, Push |
| Baum aus dem Kataster verschwunden | Vergleich der Jahresstände | sofort, Push |
| Ersatzbaum erkannt | Vergleich der Jahresstände oder bestätigte Meldung „neu gepflanzt“ | sofort, Push |
| Meldung „gefällt“ oder „Stumpf“ | Nutzermeldung | sofort, Push |
| Neues Foto oder neuer Kommentar | nach Freigabe | gesammelt, täglich |

- Kanäle: Web Push (installierte Web-App), E-Mail-Zusammenfassung täglich oder wöchentlich, Liste in der App.
- Einstellungen je Ereignistyp und Kanal; Ruhezeiten 22–7 Uhr.
- Wer einer Straße folgt, bekommt nur Fällliste, Verschwinden und Ersatz – keine Fotos und Kommentare.
- Hinweis: Web Push auf iPhones funktioniert nur für Web-Apps, die zum Home-Bildschirm hinzugefügt wurden; die App muss das erklären.

## Karte, Filter und Oberfläche

Einstieg ist eine Vollbildkarte auf Finkenwerder; jeder Baum ist ein Punkt, dessen Farbe den Status zeigt und dessen Größe dem Kronendurchmesser folgt. Die Oberfläche ist für das Smartphone im Hochformat gebaut und funktioniert auch am Desktop.

### Karte

- Punktfarben: aktiv (grün), auf Fällliste (orange), verschwunden (grau, hohl), Ersatz erkannt (grün mit Ring), von Nutzer:innen erfasst (gestrichelt).
- Beim Herauszoomen Bündelung (Cluster) mit Anzahl.
- Standort-Button zentriert auf die eigene Position; Adresssuche.
- Hintergrund: ruhige, helle Grundkarte; optional Luftbild.

### Filter

Als ausklappbares Panel unten (Bottom Sheet), kombinierbar, im URL-Hash teilbar:

- Baumart / Gattung (Mehrfachauswahl mit Suche)
- Stammumfang (Schieberegler, cm)
- Pflanzjahr (Schieberegler)
- Kronendurchmesser (Schieberegler, m)
- Status: aktiv, auf Fällliste, verschwunden, Ersatz erkannt, Ersatz offen
- Fällliste: alle / bestimmte Liste
- Nur Bäume, denen ich folge

### Baumseite

Öffnet sich als Bottom Sheet über der Karte, voll aufziehbar, mit eigener teilbarer Adresse (`/baum/<baumnummer>`).

1. Kopf: Art (deutsch/lateinisch), Baumnummer, Adresse, Status-Badge, Folgen-Button.
2. Fakten: Pflanzjahr und Alter, Stammumfang, Kronendurchmesser.
3. Zeitleiste: Jahresstände, Fälllisten-Eintrag, Meldungen, Fällung, Ersatz – bei Nachfolgern mit Link zum Vorgänger und umgekehrt.
4. Fotos (Galerie), Kommentare, Button „Zustand melden“.
5. Links: Google Maps / OSM, offizielles Kataster, Meldeweg der Stadt für akute Schäden.

### Weitere Ansichten

- **Bilanz:** Tabelle pro Straße mit Fällungen, zugesagtem und erkanntem Ersatz, CSV-Export.
- **Fällliste:** Liste aller Einträge mit Zuordnungsstatus; von dort in die Baumseite.
- **Mein Bereich:** gefolgte Bäume, eigene Beiträge, Einstellungen.

Sprache: Deutsch, Englisch über das vorhandene i18n von Gieß den Kiez. Barrierefreiheit: WCAG 2.1 AA, Karte zusätzlich als Listenansicht bedienbar.

## Betrieb, Recht, Kosten

Phase 1 kommt ohne Nutzerinhalte aus und ist mit wenig Aufwand zu betreiben; ab Phase 2 braucht es eine verantwortliche Stelle und eine dauerhafte Moderation.

### Rollen

| Rolle | Aufgabe |
| --- | --- |
| Betreiber | rechtlich verantwortlich (Impressum, Datenschutz, Haftung für Inhalte); Optionen: eigene UG, Verein, Kooperation mit Bezirk oder Behörde |
| Redaktion | Fälllisten importieren und Zuordnungen prüfen, Jahresstand-Import freigeben |
| Moderation | Warteschlange für Fotos, Kommentare, Meldungen; Ziel: Bearbeitung innerhalb von 48 Stunden |
| Technik | Updates, Backups, Monitoring |

### Lizenzen und Rechte

- Gieß den Kiez: MIT-Lizenz – Copyright-Hinweis beibehalten, Herkunft in „Über“ nennen.
- Straßenbaumkataster: Nutzungsbedingungen in den [Metadaten](https://metaver.de/trefferanzeige?cmd=doShowDocument&docuuid=C1C61928-C602-4E37-AF31-2D23901E2540) prüfen und Namensnennung umsetzen.
- Kartendaten: Namensnennung OpenStreetMap bzw. Mapbox.
- Nutzerfotos: Lizenz beim Upload (siehe Moderation).

### Kostenpositionen

- Datenbank und Speicher (Supabase oder eigener Server), Frontend-Hosting.
- Kartenkacheln (entfällt weitgehend mit MapLibre und eigenen PMTiles).
- Bildprüfung pro Foto (Vision-API) – skaliert mit der Zahl der Uploads.
- E-Mail-Versand für Login und Zusammenfassungen.
- Domain; ggf. Rechtsberatung für Nutzungsbedingungen und Datenschutz.

Konkrete Beträge hängen von der Hosting-Entscheidung und der Nutzung ab und sind vor Phase 2 zu kalkulieren.

## Umsetzungsplan

Die Umsetzung läuft in acht Meilensteinen; Meilenstein 0 ist dringend, weil der Kataster-Stand 1.1.2026 voraussichtlich im Januar 2027 ersetzt wird.

1. **M0 – Daten sichern (sofort):** Skript, das den aktuellen Kataster-Stand für ganz Hamburg als GeoJSON und FlatGeobuf mit Prüfsumme ablegt. Fertig, wenn 229.876 Bäume gespeichert und stichprobenartig geprüft sind.
2. **M1 – Fork und Grundgerüst:** Repositories `giessdenkiez-de` und `giessdenkiez-de-postgres-api` forken, lokal mit Supabase starten, Berlin-Inhalte (Texte, Bezirke, Pumpen, Regen) entfernen, Karte auf Finkenwerder zentrieren. Fertig, wenn die App lokal läuft und Finkenwerder zeigt.
3. **M2 – Datenmodell und Harvester:** Migrationen für die Tabellen aus dem Datenmodell; Harvester lädt Finkenwerder, schreibt `kataster_snapshot`, `kataster_tree_version`, `site`, `tree`. Fertig, wenn 1.609 Bäume mit Standorten in der Datenbank sind und der Import wiederholbar ist.
4. **M3 – Karte, Filter, Baumseite (F1–F3):** Fertig, wenn die Akzeptanzkriterien erfüllt sind und die Seite `/baum/H287-136-1` die Balsam-Pappel am Hein-Saß-Weg zeigt.
5. **M4 – Fälllisten (F4–F6):** Parser für beide vorliegenden PDFs, Zuordnung nach dem Algorithmus, Redaktionsansicht, Bilanz mit CSV-Export. Fertig, wenn die Zuordnung die Ergebnisse aus dem Anhang reproduziert.
6. **M5 – Jahresstand-Vergleich:** Vergleich zweier Stände mit Events; getestet mit einem künstlich veränderten Stand, später mit dem echten Stand 1.1.2027. Ende Phase 1, Veröffentlichung.
7. **M6 – Beteiligung (F7–F11, F14):** Login, Folgen, Meldungen, Kommentare, Fotos mit Prüfkette, Moderationsbereich, Web Push. Vorher Betreiber und Rechtstexte klären. Ende Phase 2.
8. **M7 – Erweiterung (F12, F13):** von Nutzer:innen erfasste Bäume, Gießen, Kachel-Umstellung, weitere Stadtteile. Ende Phase 3.

### Hinweise für die Umsetzung mit Claude Code

- Dieses Konzept als `docs/konzept.md` ins Repository legen; eine `CLAUDE.md` verweist darauf und nennt Konventionen (TypeScript strict, Tests mit Vitest/Playwright wie im Upstream, deutsche UI-Texte über i18n).
- Pro Meilenstein ein Branch und ein Pull Request; Akzeptanzkriterien aus der Funktionstabelle als Testfälle.
- Upstream-Kompatibilität möglichst erhalten (eigene Module statt Umbau vorhandener Komponenten), damit Verbesserungen von Gieß den Kiez übernommen werden können.
- Die bereits erstellte Bilanz-Tabelle (Sheet „Ersatzpflanzungen Hamburg-Mitte“) dient als Testorakel für M4.

## Offene Fragen

- [ ] Wer betreibt das Baumbuch ab Phase 2 (UG, Verein, Kooperation mit Bezirk/Behörde)?
- [ ] Welche Nutzungsbedingungen gelten für das Straßenbaumkataster, und in welcher Form ist die Namensnennung nötig?
- [ ] Bewahrt das Transparenzportal frühere Jahresstände auf? Falls ja, lassen sich Fällungen und Pflanzungen rückwirkend auswerten.
- [ ] Bedeutet die Endung `-2` in der Baumnummer offiziell „Nachfolgebaum am selben Standort“? Nachfrage beim Baumkataster-Support.
- [ ] Gibt es Fälllisten als maschinenlesbare Datei, und gibt es Nachträge zwischen den Listen?
- [ ] Werden Notfällungen und Fällungen für Bauvorhaben anderer Stellen veröffentlicht?
- [ ] Mapbox beibehalten oder auf MapLibre mit eigenen Kacheln umstellen?
- [ ] Welcher Anbieter prüft Fotos, und ist eine Verarbeitung in der EU gesichert?
- [ ] Name und Domain: „Baumbuch“ ist ein Arbeitstitel – Markenrecht prüfen.
- [ ] Kooperation mit CityLAB Berlin bzw. Technologiestiftung (Beratungsangebot „DeineStadtGießt“) anfragen?
- [ ] Was macht die bestehende iOS-App „Trees Hamburg“, und überschneidet sie sich?

## Anhang: Erkenntnisse aus der Vorarbeit

Die Algorithmen wurden im Dezember 2026 mit den Fälllisten Hamburg-Mitte und dem Kataster-Stand 1.1.2026 erprobt; die Ergebnisse stehen in der Tabelle [Ersatzpflanzungen Hamburg-Mitte – Bilanz Straßenbäume](https://claude.ai/artifact/NLCqtmnMsibdAAAGs74T22).

### Ergebnis der Zuordnung

142 Straßenbäume aus beiden Listen, aufgeteilt auf 111 Zeilen (eine je Baum, außer bei Spannen):

| Qualität | Zeilen |
| --- | --- |
| eindeutig | 71 |
| eindeutig (manuell geprüft) | 3 |
| wahrscheinlich | 2 |
| mehrdeutig | 22 |
| nur Straße (Spanne) | 8 |
| kein Treffer | 5 |

Alle zugeordneten Altbäume standen am 1.1.2026 noch im Kataster – auch die aus der Liste vom Oktober 2025, die also erst 2026 gefällt wurden.

### Prüffälle

| Liste | Eintrag | Baumnummer | Hinweis |
| --- | --- | --- | --- |
| Okt 2025 | Hein-Saß-Weg, Pappel, 235 cm | H287-136-1 | Straße hat 210 Bäume; ohne Stammumfang nicht auffindbar |
| Sep 2026 | Hein-Saß-Weg, Pappel, 192 cm | H287-43-1 | Kanadische Pappel H287-189-1 steht 9 m daneben |
| Okt 2025 | Finksweg, Mehlbeere, 149 cm | F123-47-1 | Kataster führt sie als Oxelbeere (Sorbus) |
| Sep 2026 | Neßdeich g36, Linde, 154 cm | N033-102-1 | drei Linden mit 154 cm in der Straße; Hausnummer „ggü.35“ entscheidet |
| Sep 2026 | Wikingerstraße, Linde, 158 cm | W257-6-1 | Tippfehler in der Liste (Wikingstraße) |
| Okt 2025 | Osterfelddeich 72, Esche, 100 cm | – | nicht im Kataster gefunden |

### Abweichende Straßennamen (Liste → Kataster)

Wendestraße → Wendenstraße · Wikingerstraße → Wikingstraße · Finkenwerden Landscheideweg → Finkenwerder Landscheideweg · Billhohner Deich → Billhorner Deich · Gustav-Klimt-Straße → Gustav-Klimt-Weg · Heidblöck → Heideblöck · Barsbüttler Weg → Barsbütteler Weg · Feininger Straße → Feiningerstraße · Zeidler Straße → Zeidlerstraße · Stormanstraße → nicht gefunden.

### Gattungen (Liste → `gattung_latein`)

Linde Tilia · Ahorn, Bergahorn, Silberahorn Acer · Eiche Quercus · Kirsche, Zierkirsche Prunus · Mehlbeere Sorbus · Birke Betula · Esche Fraxinus · Pappel Populus · Ulme Ulmus · Robinie, Kugelrobinie Robinia · Amberbaum Liquidambar · Kastanie Aesculus · Erle Alnus · Baumhasel Corylus · Weide Salix · Hainbuche Carpinus · Kiefer Pinus · Platane Platanus · Mammutbaum Metasequoia/Sequoiadendron · Buche Fagus.

### Finkenwerder in Zahlen (Stand 1.1.2026)

1.609 Straßenbäume; 32 davon mit Baumnummer-Endung `-2` (Median-Pflanzjahr 2023, frühestes 2008). Pflanzungen der noch stehenden Bäume: 2016 = 70, 2023 = 14, 2024 = 17, 2025 = 3.

### Beispielabfrage

```
GET https://api.hamburg.de/datasets/v1/strassenbaumkataster/collections/strassenbaumkataster_hh/items?f=json&stadtteil=Finkenwerder&limit=1000&offset=0
```

Sources: [Gieß den Kiez auf GitHub](https://github.com/technologiestiftung/giessdenkiez-de) · [Straßenbaumkataster OGC API](https://api.hamburg.de/datasets/v1/strassenbaumkataster) · [Straßenbäume online – FAQ](https://www.hamburg.de/politik-und-verwaltung/behoerden/bukea/themen/hamburgs-gruen/baeume/strassenbaeume-online/strassenbaeume-online-faq-274306) · [CityLAB: Gieß den Kiez für andere Städte](https://citylab-berlin.org/wp-content/uploads/Two-Pager-Giess_den_Kiez-0326_DE.pdf)
