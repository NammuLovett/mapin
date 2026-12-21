-- Prueba de humo de la entrada automática (API), tras gestion_smoke.sql y gestion_importar_smoke.sql.
\set ON_ERROR_STOP 1
-- La editora crea una clave; la colaboradora no puede.
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000006', false);
do $$ begin
  perform public.gestion_intake_key_create('ceuta', 'No vale');
  raise exception 'debería fallar';
exception when insufficient_privilege then null; end $$;
select 'colaboradora no crea claves', true;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000002', false);
select set_config('test.key', public.gestion_intake_key_create('ceuta', 'Formulario de turismo'), false);
select 'clave empieza por mapin_', current_setting('test.key') like 'mapin\_%';
select 'se lista sin la clave', (public.gestion_intake_keys('ceuta') -> 0 ->> 'prefix') = left(current_setting('test.key'), 12)
  and not (public.gestion_intake_keys('ceuta')::text like '%' || current_setting('test.key') || '%');

-- Sin sesión (como la ruta /api/propuestas).
select set_config('request.jwt.claim.sub', '', false);
do $$ begin
  perform public.intake_propose('mapin_falsa', '[{"name":"Algo"}]');
  raise exception 'debería fallar';
exception when invalid_authorization_specification then null; end $$;
select 'clave falsa rechazada', true;
select 'entra tolerante', public.intake_propose(current_setting('test.key'), '[
  {"name":"Mercadillo de prueba API","startsAt":"2027-03-01T10:00:00+01:00","endsAt":"2027-03-01T09:00:00+01:00",
   "location":{"lat":40.4,"lng":-3.7},"status":"published","checkInRadius":5000,"contact":"a@b.es"},
  {"name":"x"},
  {"kind":"fixed","name":"Mirador propuesto por API","location":{"lat":35.889,"lng":-5.31}}]')
  = '{"slugs": ["mercadillo-de-prueba-api", "mirador-propuesto-por-api"], "errors": [{"row": 2, "error": "name_required"}], "accepted": 2}'::jsonb;
select 'fin anterior al inicio → vacío', not ((select data from public.place_proposals where slug = 'mercadillo-de-prueba-api') ? 'endsAt');
select 'punto lejano descartado', not ((select data from public.place_proposals where slug = 'mercadillo-de-prueba-api') ? 'location');
select 'sin estado ni radio', not ((select data from public.place_proposals where slug = 'mercadillo-de-prueba-api') ?| array['status', 'checkInRadius']);
select 'canal api con su etiqueta', (select channel || '|' || source || '|' || contact from public.place_proposals where slug = 'mirador-propuesto-por-api' or slug = 'mercadillo-de-prueba-api' order by id limit 1) = 'api|Formulario de turismo|a@b.es';
select 'repetida ignorada', (public.intake_propose(current_setting('test.key'), '[{"name":"Mercadillo de prueba API","startsAt":"2027-03-01T10:00:00+01:00"}]') ->> 'accepted')::int = 0;
-- Lo ya revisado o ya publicado no vuelve a entrar.
update public.place_proposals set status = 'rejected' where slug = 'mercadillo-de-prueba-api';
select 'rechazada: no vuelve', public.intake_propose(current_setting('test.key'), '[{"name":"Mercadillo de prueba API","startsAt":"2027-03-01T10:00:00+01:00"}]') -> 'errors' -> 0 ->> 'error' = 'duplicate';
select 'ya en el mapa: no entra', public.intake_propose(current_setting('test.key'),
  (select jsonb_build_array(jsonb_build_object('name', name, 'startsAt', starts_at)) from public.places where slug = 'romeria-san-antonio-2027')) -> 'errors' -> 0 ->> 'error' = 'duplicate';
select 'el mapa no cambia', not exists (select 1 from public.places where slug = 'mirador-propuesto-por-api');

-- La editora la ve en la bandeja y revoca la clave.
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000002', false);
select 'en la bandeja', exists (select 1 from jsonb_array_elements(public.gestion_proposals('ceuta')) x where x ->> 'channel' = 'api');
select public.gestion_intake_key_revoke((select id from public.intake_keys limit 1));
select set_config('request.jwt.claim.sub', '', false);
do $$ begin
  perform public.intake_propose(current_setting('test.key'), '[{"name":"Algo más"}]');
  raise exception 'debería fallar';
exception when invalid_authorization_specification then null; end $$;
select 'clave revocada ya no entra', true;
