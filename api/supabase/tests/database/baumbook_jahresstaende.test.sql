begin;
select plan(13);

-- Zwei Mini-Stände im Stadtteil „Teststadt“ (Stichtage weit vor den echten Ständen)
--   1  bleibt, Stammumfang wächst
--   2  verschwindet, Nachfolger 12 am selben Standort (Baumnummer X9-2-2)
--   3  verschwindet, Nachfolger 13 mit anderer Baumnummer 10 m entfernt
--   4  verschwindet ohne Ersatz (nächster neuer Baum 15 weit weg)
--   5  Art geändert
--   6  um 30 m verschoben
create temp table _f (stand int, baumid int, nr text, art text, lng float, lat float, stu int);
insert into _f values
	(1, 1, 'X9-1-1', 'Tilia cordata', 9.80000, 53.50000, 100),
	(1, 2, 'X9-2-1', 'Tilia cordata', 9.80100, 53.50000, 150),
	(1, 3, 'X9-3-1', 'Acer platanoides', 9.80200, 53.50000, 120),
	(1, 4, 'X9-4-1', 'Fraxinus excelsior', 9.80300, 53.50000, 90),
	(1, 5, 'X9-5-1', 'Prunus avium', 9.80400, 53.50000, 60),
	(1, 6, 'X9-6-1', 'Quercus robur', 9.80500, 53.50000, 200),
	(2, 1, 'X9-1-1', 'Tilia cordata', 9.80000, 53.50000, 103),
	(2, 5, 'X9-5-1', 'Prunus serrulata', 9.80400, 53.50000, 62),
	(2, 6, 'X9-6-1', 'Quercus robur', 9.80545, 53.50000, 201),
	(2, 12, 'X9-2-2', 'Tilia cordata', 9.80105, 53.50003, 18),
	(2, 13, 'X9-77-1', 'Acer campestre', 9.80215, 53.50000, 20),
	(2, 15, 'X9-99-1', 'Sorbus aria', 9.81000, 53.50000, 20);

create function pg_temp.stand(p_stand int, p_tag date) returns bigint language plpgsql as $$
declare v bigint;
begin
	v := public.kataster_snapshot_anlegen(p_tag, now(), 'test', (select count(*)::int from _f where stand = p_stand), 'sha-' || p_stand);
	perform public.kataster_versionen_einfuegen(v, (
		select jsonb_agg(jsonb_build_object(
			'type', 'Feature',
			'geometry', jsonb_build_object('type', 'MultiPoint', 'coordinates', jsonb_build_array(jsonb_build_array(lng, lat))),
			'properties', jsonb_build_object('baumid', 9000000 + baumid, 'baumnummer', nr, 'art_latein', art,
				'art_deutsch', art, 'stammumfang', stu, 'stadtteil', 'Teststadt')
		)) from _f where stand = p_stand
	));
	perform public.kataster_stand_uebernehmen(v, 'Teststadt');
	return v;
end $$;

select is(
	public.kataster_staende_vergleichen(pg_temp.stand(1, '1990-01-01'), 'Teststadt') -> 'vergleich',
	'null'::jsonb,
	'Erster Stand: nichts zu vergleichen'
);

select is(
	public.kataster_staende_vergleichen(pg_temp.stand(2, '1991-01-01'), 'Teststadt'),
	'{"stichtag": "1991-01-01", "vergleich": "1990-01-01", "verschwunden": 3, "neu": 3, "ersatz_erkannt": 2, "art_geaendert": 1, "verschoben": 1}'::jsonb,
	'Vergleich zählt verschwunden, neu, Ersatz, Art und Verschiebung'
);

select is((select status from public.tree where baumid = 9000002), 'verschwunden', 'Gefällter Baum bleibt als verschwunden');
select is((select status from public.tree where baumid = 9000001), 'aktiv', 'Bleibender Baum ist aktiv');
select is((select stammumfang from public.tree where baumid = 9000001), 103::numeric, 'Neue Version übernommen');

select is(
	(select v.baumid from public.tree n join public.tree v on v.id = n.vorgaenger_id where n.baumid = 9000012),
	9000002::bigint,
	'Nachfolger am selben Standort erkannt'
);
select is(
	(select v.baumid from public.tree n join public.tree v on v.id = n.vorgaenger_id where n.baumid = 9000013),
	9000003::bigint,
	'Nachfolger im Umkreis von 20 m erkannt'
);
select is(
	(select n.site_id = v.site_id from public.tree n join public.tree v on v.id = n.vorgaenger_id where n.baumid = 9000013),
	true,
	'Nachfolger übernimmt den Standort'
);
select is((select vorgaenger_id from public.tree where baumid = 9000015), null, 'Weiter entfernter Baum ist kein Ersatz');

select is(
	(select array_agg(e.typ order by e.typ) from public.event e join public.tree t on t.id = e.tree_id where t.baumid between 9000000 and 9000099),
	array['art_geaendert', 'ersatz_erkannt', 'ersatz_erkannt', 'kataster_entfernt', 'kataster_entfernt', 'kataster_entfernt'],
	'Ereignisse: dreimal entfernt, zweimal Ersatz, einmal Art; Verschiebung ohne Ereignis'
);

-- Wiederholung ändert nichts
select public.kataster_staende_vergleichen((select id from public.kataster_snapshot where stichtag = '1991-01-01'), 'Teststadt');
select is(
	(select count(*)::int from public.event e join public.tree t on t.id = e.tree_id where t.baumid between 9000000 and 9000099),
	6,
	'Zweiter Lauf erzeugt keine doppelten Ereignisse'
);

-- Baumseite: Vorgänger, Nachfolger und Chronik
select is(
	(select array[vorgaenger_baumnummer, nachfolger_baumnummer] from public.tree_page where baumid = 9000012),
	array['X9-2-1', null],
	'Baumseite des Nachfolgers nennt den Vorgänger'
);
select is(
	(select array[nachfolger_baumnummer, ereignisse -> 0 ->> 'typ'] from public.tree_page where baumid = 9000002),
	array['X9-2-2', 'kataster_entfernt'],
	'Baumseite des Altbaums nennt Nachfolger und Ereignis'
);

select * from finish();
rollback;
