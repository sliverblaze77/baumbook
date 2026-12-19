begin;
select plan(9);

select has_table('public', 'kataster_snapshot', 'Jahresstände');
select has_table('public', 'kataster_tree_version', 'Rohzeilen je Stand');
select has_table('public', 'site', 'Standorte');
select has_table('public', 'tree', 'Bäume');

select is(public.standort_key('H287-136-1'), 'H287-136', 'Standort-Schlüssel ohne laufende Nummer');
select is(public.standort_key('kaputt'), null, 'Kein Schlüssel ohne Muster');

-- Import eines Mini-Stands, zweimal
select public.kataster_snapshot_anlegen('1999-01-01', now(), 'test', 2, 'abc');
select public.kataster_versionen_einfuegen(
	(select id from public.kataster_snapshot where stichtag = '1999-01-01'),
	'[{"type":"Feature","geometry":{"type":"MultiPoint","coordinates":[[9.86,53.53]]},"properties":{"baumid":1,"baumnummer":"X1-1-1","stadtteil":"Test","pflanzjahr":0}},
	  {"type":"Feature","geometry":{"type":"MultiPoint","coordinates":[[9.87,53.54]]},"properties":{"baumid":2,"stadtteil":"Test"}}]'::jsonb
);
select public.kataster_stand_uebernehmen((select id from public.kataster_snapshot where stichtag = '1999-01-01'), 'Test');
select public.kataster_stand_uebernehmen((select id from public.kataster_snapshot where stichtag = '1999-01-01'), 'Test');

select is((select count(*)::int from public.tree where baumid in (1, 2)), 2, 'Zwei Bäume, auch nach zweitem Lauf');
select is((select pflanzjahr from public.tree where baumid = 1), null, 'Pflanzjahr 0 wird leer');

select throws_ok(
	$$select public.kataster_versionen_einfuegen((select id from public.kataster_snapshot where stichtag = '1999-01-01'), '[]'::jsonb)$$,
	'P0001',
	null,
	'Abgeschlossener Stand ist unveränderlich'
);

select * from finish();
rollback;
