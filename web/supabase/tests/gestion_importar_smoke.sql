-- Prueba de humo de importar y de la bandeja de propuestas (tras migraciones, seed y gestion_smoke.sql).
\set ON_ERROR_STOP 1
insert into auth.users (id, email) values ('a0000000-0000-0000-0000-000000000006', 'turismo@ceuta.test');
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000001', false);
select public.gestion_grant('turismo@ceuta.test', 'ceuta', 'colaborador', 'Oficina de turismo');

-- La colaboradora propone un evento nuevo y un cambio de texto en un sitio publicado.
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000006', false);
do $$ begin
  perform public.gestion_save_place('ceuta', public.gestion_places('ceuta') -> 0);
  raise exception 'debería fallar';
exception when insufficient_privilege then null; end $$;
select 'colaboradora no guarda directo', true;
select 'propone 2', public.gestion_propose('ceuta', '[
  {"slug":"concierto-prueba","kind":"event","name":"Concierto de prueba","location":{"lat":35.8885,"lng":-5.3160},
   "startsAt":"2027-02-01T19:00:00+01","endsAt":"2027-02-01T21:00:00+01","venue":"Teatro","status":"published"},
  {"slug":"plaza-de-africa","summary":"Texto propuesto por turismo"}]', 'agenda-febrero.json') = 2;
select 'el mapa no cambia todavía', (select summary from public.places where slug = 'plaza-de-africa') <> 'Texto propuesto por turismo';
select 'el estado propuesto se ignora', not ((public.gestion_proposals('ceuta') -> 0 -> 'data') ? 'status');

-- La editora acepta una y rechaza otra.
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000002', false);
select public.gestion_review((select id from public.place_proposals where slug = 'concierto-prueba'), true);
select public.gestion_review((select id from public.place_proposals where slug = 'plaza-de-africa'), false, 'Mejor el texto actual');
select 'aceptado: evento publicado', (select status::text from public.places where slug = 'concierto-prueba') = 'published';
select 'rechazado: sin cambios', (select summary from public.places where slug = 'plaza-de-africa') <> 'Texto propuesto por turismo';
select 'bandeja vacía', jsonb_array_length(public.gestion_proposals('ceuta')) = 0;
select 'historial guarda todas', jsonb_array_length(public.gestion_proposals('ceuta', 'all')) = 2;

-- Importar en bloque: cambia solo los campos que vienen; todo o nada.
select 'importa', public.gestion_import('ceuta', '[{"slug":"catedral","hours":null,"checkInRadius":120},
  {"slug":"mirador-nuevo","name":"Mirador nuevo","location":{"lat":35.89,"lng":-5.30}}]') = '{"created": 1, "updated": 1}';
select 'solo cambió el radio', (select check_in_radius = 120 and summary <> '' from public.places where slug = 'catedral');
select 'nuevo nace en borrador', (select status::text from public.places where slug = 'mirador-nuevo') = 'pending';
do $$ begin
  perform public.gestion_import('ceuta', '[{"slug":"catedral","checkInRadius":200},{"slug":"lejos-2","name":"Lejos","location":{"lat":40,"lng":-3}}]');
  raise exception 'debería fallar';
exception when others then
  if sqlerrm not like 'row 2: too_far_from_city' then raise; end if;
end $$;
select 'fila 2 mala: no se guarda nada', (select check_in_radius from public.places where slug = 'catedral') = 120;

-- La lectora no importa ni propone.
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000003', false);
do $$ begin
  perform public.gestion_propose('ceuta', '[{"slug":"x-x","name":"X"}]');
  raise exception 'debería fallar';
exception when insufficient_privilege then null; end $$;
select 'lectora no propone', true;

-- Formulario público: sesión anónima, campos limitados, 5 al día.
insert into auth.users (id, is_anonymous) values ('c0000000-0000-0000-0000-000000000001', true);
select set_config('request.jwt.claim.sub', 'c0000000-0000-0000-0000-000000000001', false);
select 'formulario: slug con sufijo si existe', public.propose_public('ceuta', '{"kind":"event","name":"Concierto prueba","startsAt":"2027-03-01T19:00:00+01",
  "endsAt":"2027-03-01T21:00:00+01","venue":"Plaza","status":"published","checkInRadius":500,"sourceUrl":"https://ejemplo.org/x"}',
  'Ana', 'ana@ejemplo.org') like 'concierto-prueba-%';
select 'formulario: sin estado ni radio', (select not (data ? 'status') and not (data ? 'checkInRadius') and contact = 'ana@ejemplo.org' and channel = 'formulario'
  from public.place_proposals where channel = 'formulario');
select public.propose_public('ceuta', jsonb_build_object('kind','fixed','name','Sitio ' || g)) from generate_series(1, 4) g;
do $$ begin
  perform public.propose_public('ceuta', '{"kind":"fixed","name":"Uno más"}');
  raise exception 'debería fallar';
exception when others then
  if sqlerrm <> 'rate_limited' then raise; end if;
end $$;
select 'formulario: máximo 5 al día', true;
