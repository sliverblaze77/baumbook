begin;
select plan(12);

-- Testbaum, Verfasserin, zwei Meldende, Moderatorin
insert into public.site (id, standort_key, geom) values ('00000000-0000-0000-0000-0000000000a2', 'TEST-2', ST_SetSRID(ST_MakePoint(9.86, 53.53), 4326));
insert into public.tree (id, site_id, baumid, baumnummer, geom) values ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000a2', 999999998, 'TEST-2-1', ST_SetSRID(ST_MakePoint(9.86, 53.53), 4326));
insert into auth.users (id, email) values
	('00000000-0000-0000-0000-0000000000d1', 'verfasserin@test.local'),
	('00000000-0000-0000-0000-0000000000d2', 'melder1@test.local'),
	('00000000-0000-0000-0000-0000000000d3', 'melder2@test.local'),
	('00000000-0000-0000-0000-0000000000d4', 'moderatorin@test.local');
insert into public.user_role (user_id, rolle) values ('00000000-0000-0000-0000-0000000000d4', 'moderation');
insert into public.comment (id, tree_id, user_id, text, mod_status, moderiert_am) overriding system value values
	(900001, '00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000d1', 'Schon frei', 'frei', now()),
	(900002, '00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000d1', 'Wartet auf Prüfung', 'pruefung', null);

-- F10: Nachrichten sind meldbar, ab zwei Meldungen ausgeblendet
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d2","role":"authenticated"}', true);
select lives_ok($$insert into public.report (comment_id, grund) values (900001, 'unfreundlich')$$, 'Angemeldete Person meldet eine Nachricht');
select is((select count(*)::int from public.comment_public where id = 900001), 1, 'Nach einer Meldung noch sichtbar');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d3","role":"authenticated"}', true);
insert into public.report (comment_id) values (900001);
select is((select count(*)::int from public.comment_public where id = 900001), 0, 'Ab zwei Meldungen ausgeblendet');

-- Normale Konten sehen keine Warteschlange und dürfen nicht moderieren
select is((select count(*)::int from public.moderation_warteschlange), 0, 'Warteschlange bleibt für Nicht-Moderation leer');
select throws_ok($$select public.nachricht_moderieren(900002, 'freigeben')$$, '42501', null, 'Nicht-Moderation darf nicht entscheiden');

-- F14: Moderation
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d4","role":"authenticated"}', true);
select is(
	(select array_agg(id order by id) from public.moderation_warteschlange where baumid = 999999998),
	array[900001::bigint, 900002::bigint],
	'Warteschlange enthält gemeldete und ungeprüfte Nachrichten'
);
select lives_ok($$select public.nachricht_moderieren(900001, 'freigeben')$$, 'Moderation gibt gemeldete Nachricht wieder frei');
select lives_ok($$select public.nachricht_moderieren(900002, 'sperren', 'Spam')$$, 'Moderation lehnt ab und sperrt');
select is(
	(select array_agg(aktion order by id) from public.moderation_protokoll where text_kopie in ('Schon frei', 'Wartet auf Prüfung')),
	array['freigeben', 'sperren'],
	'Jede Entscheidung steht im Protokoll'
);

-- Wieder freigegeben ist für alle sichtbar, gesperrtes Konto kann nicht pinnen
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*)::int from public.comment_public where id = 900001), 1, 'Erledigte Meldungen blenden nicht mehr aus');
select is((select nachrichten from public.baum_beitraege where baumid = 999999998), 1, 'Filter „hat Nachrichten“ zählt nur freigegebene');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d1","role":"authenticated"}', true);
select throws_ok(
	$$insert into public.comment (tree_id, text) values ('00000000-0000-0000-0000-0000000000b2', 'Noch eine')$$,
	'P0403', null,
	'Gesperrtes Konto kann nichts pinnen'
);

select * from finish();
rollback;
