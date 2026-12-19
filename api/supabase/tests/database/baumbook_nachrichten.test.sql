begin;
select plan(6);

-- Testbaum und Testperson
insert into public.site (id, standort_key, geom) values ('00000000-0000-0000-0000-0000000000a1', 'TEST-1', ST_SetSRID(ST_MakePoint(9.86, 53.53), 4326));
insert into public.tree (id, site_id, baumid, geom) values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a1', 999999999, ST_SetSRID(ST_MakePoint(9.86, 53.53), 4326));
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000c1', 'pin@test.local');
delete from public.profiles where id = '00000000-0000-0000-0000-0000000000c1';
insert into public.profiles (id, username) values ('00000000-0000-0000-0000-0000000000c1', 'Pinnerin');

-- als angemeldete Person
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);

select lives_ok(
	$$insert into public.comment (tree_id, text) values ('00000000-0000-0000-0000-0000000000b1', 'Danke für den Schatten!')$$,
	'Angemeldete Person pinnt eine Nachricht'
);
select throws_ok(
	$$insert into public.comment (tree_id, text, mod_status) values ('00000000-0000-0000-0000-0000000000b1', 'Selbst freigegeben', 'frei')$$,
	'42501', null,
	'Eigene Freigabe ist verboten'
);
select is(
	(select anzeigename from public.comment_public where tree_id = '00000000-0000-0000-0000-0000000000b1'),
	'Pinnerin',
	'Eigene Nachricht in Prüfung ist für die Verfasserin sichtbar, mit Anzeigenamen'
);

-- als Besucher:in
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*)::int from public.comment_public where tree_id = '00000000-0000-0000-0000-0000000000b1'), 0, 'Nachricht in Prüfung ist für andere unsichtbar');

-- Moderation gibt frei
reset role;
update public.comment set mod_status = 'frei', moderiert_am = now() where tree_id = '00000000-0000-0000-0000-0000000000b1';
set local role anon;
select is((select count(*)::int from public.comment_public where tree_id = '00000000-0000-0000-0000-0000000000b1'), 1, 'Freigegebene Nachricht ist öffentlich');
select throws_ok(
	$$insert into public.comment (tree_id, text) values ('00000000-0000-0000-0000-0000000000b1', 'anonym')$$,
	'42501', null,
	'Ohne Anmeldung kein Pinnen'
);

reset role;
select * from finish();
rollback;
