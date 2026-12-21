-- Prueba de las visitas repetidas (sellos con fecha).
\set ON_ERROR_STOP 1
insert into auth.users (id) values ('22222222-2222-2222-2222-222222222222');
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);

select 'primer sello', public.check_in('calamocarro', 'gps', null, 35.91222, -5.35778) @> '{"ok":true,"already_had":false,"visits":1}';
select 'mismo día: no suma', public.check_in('calamocarro', 'gps', null, 35.91222, -5.35778) @> '{"ok":true,"visited_today":true,"visits":1}';
-- Simula que la primera visita fue ayer.
update public.place_visits set visited_on = visited_on - 1, created_at = created_at - interval '1 day'
  where user_id = '22222222-2222-2222-2222-222222222222';
select 'otro día: suma', public.check_in('calamocarro', 'gps', null, 35.91222, -5.35778) @> '{"ok":true,"already_had":true,"visit_added":true,"visits":2}';
select 'lejos: sin visita', public.check_in('calamocarro', 'gps', null, 35.90, -5.31) ->> 'reason' = 'too_far';
select 'costumbre', (public.check_in('te-moruno', 'honor') ->> 'ok')::boolean;
select 'costumbre otra vez: sin contador', not (public.check_in('te-moruno', 'honor') ? 'visits');
select 'dos sellos', count(*) = 2 from public.check_ins where user_id = auth.uid();
select 'dos visitas', count(*) = 2 from public.my_visits;
select 'eventos de serie en el catálogo', count(*) > 0 from jsonb_array_elements(public.city_catalog('ceuta') -> 'places') p where p ->> 'series' is not null;
select 'mis datos llevan las visitas', jsonb_array_length(public.export_my_data() -> 'visits') = 2;
