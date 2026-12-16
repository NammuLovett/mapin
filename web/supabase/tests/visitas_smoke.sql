-- Prueba de humo de las visitas repetidas (sellos con fecha). Base con esquema y seed.sql cargados.
-- Esperado: primer sello con visits=1; mismo día → visited_today; otro día → visit_added y visits=2;
-- lejos → too_far sin visita; costumbre por honor → sin contador; eventos de serie en city_catalog.
insert into auth.users (id) values ('22222222-2222-2222-2222-222222222222');
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', false);

select 'primer sello', public.check_in('calamocarro','gps',null,35.91222,-5.35778);
select 'mismo día', public.check_in('calamocarro','gps',null,35.91222,-5.35778);
-- Simula que la primera visita fue ayer.
update public.place_visits set visited_on = visited_on - 1, created_at = created_at - interval '1 day'
  where user_id = '22222222-2222-2222-2222-222222222222';
select 'otro día', public.check_in('calamocarro','gps',null,35.91222,-5.35778);
select 'lejos', public.check_in('calamocarro','gps',null,35.90,-5.31);
select 'costumbre', public.check_in('te-moruno','honor');
select 'costumbre otra vez', public.check_in('te-moruno','honor');
select 'check_ins', count(*) from public.check_ins where user_id = '22222222-2222-2222-2222-222222222222';
select 'visitas', count(*) from public.place_visits where user_id = '22222222-2222-2222-2222-222222222222';
select * from my_visits;
select 'series en catálogo', count(*) from jsonb_array_elements(public.city_catalog('ceuta')->'places') p where p->>'series' is not null;
select 'export con visitas', jsonb_array_length(public.export_my_data()->'visits');
