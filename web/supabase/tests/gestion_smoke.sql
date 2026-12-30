-- Prueba de humo de la vista de gestión (tras migraciones y seed).
-- Admin Mapin, editora de Ceuta, lectora de Ceuta, editor de otra ciudad y alguien sin acceso.
\set ON_ERROR_STOP 1
insert into public.cities (slug, name, center_lng, center_lat, aemet_municipio)
values ('otra', 'Otra ciudad', -6.137, 36.686, '11020');
insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'admin@mapin.test'),
  ('a0000000-0000-0000-0000-000000000002', 'editora@ceuta.test'),
  ('a0000000-0000-0000-0000-000000000003', 'lectora@ceuta.test'),
  ('a0000000-0000-0000-0000-000000000004', 'editor@otra.test'),
  ('a0000000-0000-0000-0000-000000000005', 'nadie@test');
update public.profiles set role = 'admin' where id = 'a0000000-0000-0000-0000-000000000001';

-- El admin da los accesos.
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000001', false);
select public.gestion_grant('editora@ceuta.test', 'ceuta', 'editor', 'Turismo');
select public.gestion_grant('lectora@ceuta.test', 'ceuta', 'lector');
select public.gestion_grant('editor@otra.test', 'otra', 'editor');
select 'admin ve las dos ciudades', jsonb_array_length(public.gestion_me() -> 'cities') = 2;
select 'equipo listado', jsonb_array_length(public.gestion_staff()) = 3;

-- La editora de Ceuta mueve un punto y cambia el texto.
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000002', false);
select 'editora: solo Ceuta', public.gestion_me() -> 'cities' -> 0 ->> 'role' = 'editor'
  and jsonb_array_length(public.gestion_me() -> 'cities') = 1;
select 've borradores también', jsonb_array_length(public.gestion_places('ceuta')) >= 35;
select 'guarda', (public.gestion_save_place('ceuta',
  public.gestion_places('ceuta') -> 0 || '{"summary":"Texto nuevo","location":{"lat":35.8890,"lng":-5.3150}}') ->> 'summary') = 'Texto nuevo';
select 'historial apunta quién y qué', (select h -> 0 ->> 'by' = 'editora@ceuta.test' and (h -> 0 -> 'changes') ? 'summary' and (h -> 0 -> 'changes') ? 'location'
  from (select public.gestion_place_history('ceuta', public.gestion_places('ceuta') -> 0 ->> 'slug') as h) x);
select 'crea evento', (public.gestion_save_place('ceuta', '{"slug":"prueba-evento","kind":"event","name":"Prueba","status":"pending",
  "location":{"lat":35.889,"lng":-5.31},"startsAt":"2027-01-10T10:00:00+01","endsAt":"2027-01-10T14:00:00+01","categories":["evento"]}') ->> 'kind') = 'event';
do $$ begin
  perform public.gestion_save_place('ceuta', '{"slug":"lejos","kind":"fixed","name":"Lejos","location":{"lat":40.4,"lng":-3.7}}');
  raise exception 'debería fallar';
exception when others then
  if sqlerrm <> 'too_far_from_city' then raise; end if;
end $$;
select 'punto lejos de la ciudad: rechazado', true;
do $$ begin
  perform public.gestion_places('otra');
  raise exception 'debería fallar';
exception when insufficient_privilege then null; end $$;
select 'editora no ve otra ciudad', true;
do $$ begin
  perform public.gestion_people();
  raise exception 'debería fallar';
exception when insufficient_privilege then null; end $$;
select 'editora no ve personas', true;

-- La lectora ve pero no guarda.
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000003', false);
select 'lectora lee', jsonb_array_length(public.gestion_places('ceuta')) >= 35;
do $$ begin
  perform public.gestion_save_place('ceuta', public.gestion_places('ceuta') -> 0);
  raise exception 'debería fallar';
exception when insufficient_privilege then null; end $$;
select 'lectora no guarda', true;

-- RLS directo: el editor de otra ciudad no puede tocar Ceuta.
grant usage on schema public, extensions to authenticated;
grant select, insert, update on public.places, public.place_categories, public.place_edits, public.profiles, public.city_staff to authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000004', false);
set role authenticated;
update public.places set summary = 'hackeado' where slug = 'prueba-evento';
reset role;
select 'RLS: otra ciudad no edita Ceuta', (select summary from public.places where slug = 'prueba-evento') = '';
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000005', false);
set role authenticated;
select 'RLS: sin acceso no ve borradores', count(*) = 0 from public.places where slug = 'prueba-evento';
reset role;

-- Estadísticas: 12 personas consienten y visitan; 1 no consiente.
insert into auth.users (id, is_anonymous)
select ('b0000000-0000-0000-0000-' || lpad(g::text, 12, '0'))::uuid, true from generate_series(1, 13) g;
insert into public.consents (user_id, purpose, granted, policy_version)
select id, 'usage_profile', true, 'test' from auth.users where id::text like 'b0000000%' and id <> 'b0000000-0000-0000-0000-000000000013';
update public.profiles set visitor_type = 'visitor', home_country = case when id::text like '%1' then 'MA' else 'ES' end
where id::text like 'b0000000%';
insert into public.place_visits (user_id, place_id, visited_on, method, created_at)
select u.id, p.id, '2026-12-01', 'gps', '2026-12-01 11:00+01'
from auth.users u, (select id from public.places where slug = 'plaza-de-africa') p where u.id::text like 'b0000000%';
insert into public.place_views (place_id, day, views) select id, '2026-12-01', 5 from public.places where slug = 'plaza-de-africa';
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000003', false);
select 'stats: 12 personas (sin la que no consiente)', (s -> 'totals' ->> 'people')::int = 12,
       'serie mensual', s -> 'series' -> 0 ->> 'key' = '2026-12-01',
       'países: MA no llega a 10 y no sale', not (s -> 'countries')::text like '%MA%',
       'vistas', (s -> 'totals' ->> 'views')::int = 5
from (select public.gestion_stats('ceuta', '2026-11-01', '2026-12-31', 'month') as s) x;
select 'stats: periodo con menos de 10 → oculto', s -> 'totals' ->> 'people' is null
from (select public.gestion_stats('ceuta', '2026-12-02', '2026-12-31', 'day') as s) x;
do $$ begin
  perform public.gestion_stats('otra', '2026-11-01', '2026-12-31', 'day');
  raise exception 'debería fallar';
exception when insufficient_privilege then null; end $$;
select 'lectora no ve stats de otra ciudad', true;

select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000001', false);
select 'personas (admin)', (public.gestion_people() ->> 'consented')::int = 12;
select public.gestion_revoke('lectora@ceuta.test', 'ceuta');
select 'acceso retirado', jsonb_array_length(public.gestion_staff()) = 2;
