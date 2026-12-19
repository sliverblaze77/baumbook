# Veröffentlichung unter baumbook.finkenwerder-zaehlt.de

Ende Phase 1 (Konzept, M5). Diese Anleitung bringt das Baumbook ins Netz: Datenbank bei Supabase in der EU, Oberfläche als statische Seite bei Vercel, Domain über einen DNS-Eintrag. Konten, Zugänge und Schlüssel richtet die Betreiberin selbst ein. Kein Schlüssel gehört ins Repository.

Dauer: etwa zwei Stunden, davon die meiste Zeit Warten auf Import und DNS.

## 0. Vorher klären

- **Betreiber:** Wer steht im Impressum? Die Links im Baumbook zeigen auf https://finkenwerder-zaehlt.de/impressum.html.
- **Datenschutzerklärung ergänzen:** https://finkenwerder-zaehlt.de/datenschutz.html muss das Baumbook nennen: Supabase (Datenbank und Anmeldung, Region Frankfurt), Vercel (Auslieferung der Seite), Mapbox (Kartenkacheln, Abruf aus dem Browser), E-Mail-Versand (SMTP-Anbieter aus Schritt 3), Konto mit E-Mail-Adresse, angepinnte Nachrichten und ihre Moderation.
- **Kosten:** Supabase Free pausiert Projekte nach einer Woche ohne Zugriffe ([Supabase: Project Pausing](https://supabase.com/docs/guides/platform/pausing-projects)). Für den Dauerbetrieb den Pro-Plan nehmen oder regelmäßige Zugriffe sicherstellen. Vercel Hobby ist für nicht-kommerzielle Projekte gedacht. Mapbox hat ein Freikontingent an Kartenaufrufen.

## 1. Supabase-Projekt anlegen

1. Auf https://supabase.com ein Projekt anlegen, Region **Central EU (Frankfurt)**. Datenbank-Passwort im Passwortmanager ablegen.
2. Im Dashboard unter *Project Settings → API* notieren: Project URL, `anon`-Schlüssel, `service_role`-Schlüssel. Den `service_role`-Schlüssel nur lokal für die Importe nutzen, nie im Frontend.
3. Migrationen einspielen (aus `api/`):

```sh
cd api
npx supabase@2 login
npx supabase@2 link --project-ref <project-ref>
npx supabase@2 db push --include-seed
```

`--include-seed` füllt die übernommene Gieß-den-Kiez-Tabelle `trees` mit den 1.609 Finkenwerder-Bäumen.

## 2. Daten importieren

Aus dem Repository-Wurzelverzeichnis, in dieser Reihenfolge:

```sh
export SUPABASE_URL=https://<project-ref>.supabase.co
export SUPABASE_SERVICE_ROLE_KEY=<service_role-Schlüssel>
export NODE_USE_ENV_PROXY=1   # nur hinter einem HTTP-Proxy nötig

# Kataster 1.1.2026, ganz Hamburg (229.876 Bäume)
node --experimental-strip-types harvester/src/import.ts data/snapshots/2026-01-01/hamburg.geojson.gz
# Fälllisten Hamburg-Mitte
node --experimental-strip-types harvester/src/faellliste-import.ts data/snapshots/2026-01-01/hamburg.geojson.gz
# Kartenquelle aus der Datenbank
node --experimental-strip-types harvester/src/export-karte.ts
```

Prüfen im SQL-Editor des Dashboards:

```sql
select count(*) from tree;               -- 229876
select sum(faellungen) from faellliste_bilanz;  -- 142
```

Bricht ein Stadtteil mit einer Zeitüberschreitung ab, den Import für diesen Stadtteil wiederholen: `… import.ts … --stadtteil <Name>`. Der Import ist wiederholbar.

`export-karte.ts` ändert `app/public/data/trees.geojson`. Die Datei committen, damit der nächste Build sie ausliefert.

## 3. Anmeldung einrichten

Im Dashboard unter *Authentication*:

1. **URL Configuration:** Site URL `https://baumbook.finkenwerder-zaehlt.de`. Redirect URLs: `https://baumbook.finkenwerder-zaehlt.de/**`.
2. **SMTP:** Der eingebaute Versand von Supabase schickt nur an Mitglieder des Projektteams und ist stark begrenzt ([Supabase: Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)). Für echte Nutzer:innen einen SMTP-Anbieter mit Server in der EU eintragen, Absender z. B. `baumbook@finkenwerder-zaehlt.de`. Der Anbieter verlangt SPF- und DKIM-Einträge für die Domain.
3. **E-Mail-Vorlagen:** Die Vorlagen von Gieß den Kiez nennen Berlin. Stattdessen den Inhalt dieser Dateien einfügen:

| Vorlage im Dashboard | Betreff | Datei |
| --- | --- | --- |
| Confirm signup | Baumbook: E-Mail-Adresse bestätigen | `api/supabase/templates/baumbook/bestaetigen.html` |
| Reset password | Baumbook: neues Passwort | `api/supabase/templates/baumbook/passwort.html` |
| Change email address | Baumbook: neue E-Mail-Adresse bestätigen | `api/supabase/templates/baumbook/email-aendern.html` |
| Magic link | Baumbook: anmelden | `api/supabase/templates/baumbook/magic-link.html` |

4. Eigenes Konto auf der fertigen Seite registrieren, dann im SQL-Editor Rechte für Moderation und Redaktion vergeben:

```sql
insert into public.user_role (user_id, rolle)
select id, 'admin' from auth.users where email = '<eigene Adresse>';
```

## 4. Mapbox

1. Unter https://account.mapbox.com einen **eigenen öffentlichen Token** (`pk.…`) für die Produktion anlegen.
2. Unter *URL restrictions* nur `https://baumbook.finkenwerder-zaehlt.de` erlauben. Dann ist der Token für fremde Seiten wertlos.

## 5. Vercel

1. Auf https://vercel.com das Repository `sliverblaze77/baumbook` importieren.
2. Einstellungen: *Root Directory* `app`, Framework *Vite*, Build `npm run build`, Output `dist`. `app/vercel.json` leitet alle Pfade auf `index.html` um, damit `/baum/<nummer>` und `/faellliste` funktionieren.
3. Umgebungsvariablen (Production):

| Name | Wert |
| --- | --- |
| `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `anon`-Schlüssel aus Schritt 1 |
| `VITE_MAPBOX_API_KEY` | Token aus Schritt 4 |
| `VITE_MAPBOX_STYLE_URL` | `mapbox://styles/mapbox/standard` |
| `VITE_MAPBOX_API_ENDPOINT` | `https://api.mapbox.com` |
| `VITE_MAP_BOUNDING_BOX` | `9.835,53.515,9.895,53.547` |
| `VITE_MAP_CENTER_LNG` / `VITE_MAP_CENTER_LAT` | `9.8655` / `53.5310` |
| `VITE_MAP_PITCH_DEGREES` | `45` |
| `VITE_MAP_MAX_ZOOM_LEVEL` / `VITE_MAP_MIN_ZOOM_LEVEL` | `20` / `12` |
| `VITE_MAP_INITIAL_ZOOM_LEVEL` / `VITE_MAP_LOCATION_ZOOM_LEVEL` | `14` / `17` |
| `VITE_MAP_PUMPS_SOURCE_URL` | leer |
| `VITE_BASE_URL` | `https://baumbook.finkenwerder-zaehlt.de` |
| `VITE_RECOVERY_AUTH_REDIRECT_URL` | `https://baumbook.finkenwerder-zaehlt.de/profile/reset-password` |
| `VITE_IS_TEMPORARY_BANNER_VISIBLE` | `false` |

Nicht setzen: `VITE_MATOMO_*` (ohne Matomo wird kein Zählskript geladen), `TEST_*`, `SUPABASE_SERVICE_ROLE_KEY`.

## 6. Domain

1. In Vercel unter *Settings → Domains* `baumbook.finkenwerder-zaehlt.de` hinzufügen. Vercel zeigt den nötigen DNS-Eintrag an, in der Regel einen CNAME ([Vercel: Custom Domains](https://vercel.com/docs/domains/set-up-custom-domain)).
2. Beim Anbieter, der die DNS-Einträge von finkenwerder-zaehlt.de verwaltet, diesen CNAME für `baumbook` anlegen. Die Hauptseite bleibt davon unberührt.
3. Vercel stellt das HTTPS-Zertifikat selbst aus, sobald der Eintrag greift.

## 7. Abnahme nach dem Start

- [ ] https://baumbook.finkenwerder-zaehlt.de zeigt Titelblatt und Karte von Finkenwerder.
- [ ] https://baumbook.finkenwerder-zaehlt.de/baum/H287-136-1 öffnet die Balsam-Pappel am Hein-Saß-Weg.
- [ ] Filter „Steht auf einer Fällliste“ zeigt orange Punkte, die Seite *Fällliste → Bilanz* zeigt für Finkenwerder 20 Fällungen.
- [ ] Registrierung mit einer fremden Adresse: Bestätigungsmail kommt im Baumbook-Stil an.
- [ ] Nachricht anpinnen, als Admin unter *Prüfen* freigeben, Nachricht erscheint am Baum.
- [ ] Impressum und Datenschutz unten auf der Karte führen zu finkenwerder-zaehlt.de.

## Jährlich: neuer Kataster-Stand

Ab Januar prüfen, ob der Stand 1.1. online ist (Konzept, „Jahresstand sichern“). Dann:

```sh
node --experimental-strip-types harvester/src/snapshot.ts            # sichert den Stand nach data/snapshots/<stichtag>/
node --experimental-strip-types harvester/src/import.ts data/snapshots/<stichtag>/hamburg.geojson.gz
node --experimental-strip-types harvester/src/export-karte.ts
```

Neuen Snapshot und `trees.geojson` committen. Der Import vergleicht automatisch mit dem Vorjahr und füllt in der Bilanz „Gefällt“ und „Ersatz erkannt“.
