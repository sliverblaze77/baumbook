-- Baumbook F2: Filter „hat Nachrichten oder Fotos“
-- Bäume mit sichtbaren Beiträgen. security_invoker: es zählen nur Nachrichten,
-- die die abfragende Person sehen darf. Fotos (F10) kommen mit der Tabelle photo dazu.
CREATE OR REPLACE VIEW public.baum_beitraege WITH (security_invoker = true) AS
SELECT
	t.baumid,
	count(*)::int AS nachrichten,
	0 AS fotos
FROM public.comment c
JOIN public.tree t ON t.id = c.tree_id
WHERE c.mod_status = 'frei' AND t.baumid IS NOT NULL
GROUP BY t.baumid;

GRANT SELECT ON public.baum_beitraege TO anon, authenticated;
