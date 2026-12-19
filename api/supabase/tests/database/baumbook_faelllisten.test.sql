begin;
select plan(10);

-- Testbaum, Fällliste mit einer Zeile, Redakteurin und normales Konto
insert into public.site (id, standort_key, geom) values ('00000000-0000-0000-0000-0000000000a3', 'TEST-3', ST_SetSRID(ST_MakePoint(9.86, 53.53), 4326));
insert into public.tree (id, site_id, baumid, baumnummer, status, geom) values
	('00000000-0000-0000-0000-0000000000b3', '00000000-0000-0000-0000-0000000000a3', 999999997, 'TEST-3-1', 'aktiv', ST_SetSRID(ST_MakePoint(9.86, 53.53), 4326));
insert into auth.users (id, email) values
	('00000000-0000-0000-0000-0000000000e1', 'redaktion@test.local'),
	('00000000-0000-0000-0000-0000000000e2', 'faellliste-leserin@test.local');
insert into public.user_role (user_id, rolle) values ('00000000-0000-0000-0000-0000000000e1', 'redaktion');
insert into public.felling_list (id, bezirk, stand, titel, pdf_sha256) overriding system value values
	(900001, 'Testbezirk', '2026-09-29', 'Testliste', 'test-sha');
insert into public.felling_list_entry (id, list_id, stadtteil, kennung, strasse_roh, stueck, ersatz_anzahl_ja) overriding system value values
	(900001, 900001, 'Teststadtteil', 'S', 'Teststraße', 1, 1);
insert into public.felling_match (id, entry_id, position, baumart, stu, strasse_kataster, tree_id, qualitaet) overriding system value values
	(900001, 900001, 1, 'Linde', 150, 'Teststraße', '00000000-0000-0000-0000-0000000000b3', 'mehrdeutig');

-- F4/F6: öffentlich lesbar, mehrdeutige Zuordnungen gelten nicht
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*)::int from public.faellliste_zeilen where match_id = 900001), 1, 'Fällliste ist öffentlich lesbar');
select is((select count(*)::int from public.baum_faellliste where baumid = 999999997), 0, 'Mehrdeutige Zuordnung gilt nicht für den Baum');
select is(
	(select array[faellungen, ersatz_zugesagt, altbaum_steht] from public.faellliste_bilanz where stadtteil = 'Teststadtteil'),
	array[1, 1, 1],
	'Bilanz zählt Fällung, zugesagten Ersatz und stehenden Altbaum'
);
select throws_ok($$select public.zuordnung_pruefen(900001, 'TEST-3-1')$$, '42501', null, 'Ohne Anmeldung keine Prüfung');

-- Normale Konten dürfen nicht prüfen
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}', true);
select throws_ok($$select public.zuordnung_pruefen(900001, 'TEST-3-1')$$, '42501', null, 'Nur die Redaktion prüft Zuordnungen');
select throws_ok($$update public.felling_match set qualitaet = 'manuell' where id = 900001$$, '42501', null, 'Zuordnungen sind nicht direkt änderbar');

-- F5: Redaktion bestätigt die Zuordnung
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true);
select lives_ok($$select public.zuordnung_pruefen(900001, 'TEST-3-1', 'vor Ort geprüft')$$, 'Redaktion bestätigt die Zuordnung');
select is(
	(select array[qualitaet, notiz, geprueft::text] from public.faellliste_zeilen where match_id = 900001),
	array['manuell', 'vor Ort geprüft', 'true'],
	'Geprüfte Zuordnung ist manuell, mit Notiz'
);
select is((select count(*)::int from public.baum_faellliste where baumid = 999999997), 1, 'Geprüfte Zuordnung gilt für den Baum');
select throws_ok($$select public.zuordnung_pruefen(900001, 'GIBT-ES-NICHT')$$, 'P0002', null, 'Unbekannte Baumnummer wird abgelehnt');

select * from finish();
rollback;
