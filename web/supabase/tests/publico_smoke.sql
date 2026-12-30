-- Qué ve y qué no ve quien entra sin cuenta (rol anon), y el contador de fichas.
\set ON_ERROR_STOP 1
insert into auth.users (id) values ('33333333-3333-3333-3333-333333333331'), ('33333333-3333-3333-3333-333333333332');
insert into public.check_ins (user_id, place_id, method)
select u.id, p.id, 'gps' from auth.users u, public.places p where p.slug = 'catedral';
insert into public.recommendations (user_id, place_id) select u.id, p.id from auth.users u, public.places p where p.slug = 'catedral';
update public.places set status = 'archived' where slug = 'plaza-de-africa';
update public.places set summary = 'Cambiado en la gestión' where slug = 'catedral';
insert into public.places (city_id, slug, kind, status, name, summary, location, shop)
select id, 'tienda-prueba', 'shop', 'published', 'Tienda', '', extensions.st_setsrid(extensions.st_makepoint(-5.31, 35.889), 4326)::extensions.geography,
  '{"perk":{"text":"Café gratis","conditions":null},"purchases":true,"confirmed":true}' from public.cities where slug = 'ceuta';
insert into public.campaigns (city_id, slug, name, organizer, starts_at, ends_at, distinct_shops, rubros, prize)
select id, 'campana-prueba', 'Campaña', 'Cámara', '2027-01-01', '2027-02-01', 3, '{cafe}', 'Premio' from public.cities where slug = 'ceuta';

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select set_config('test.catalog', public.city_catalog('ceuta')::text, false) is not null as x \gset
select 've lo editado', exists (select 1 from jsonb_array_elements(current_setting('test.catalog')::jsonb -> 'places') p
  where p ->> 'slug' = 'catedral' and p ->> 'summary' = 'Cambiado en la gestión');
select 'no ve lo archivado', not exists (select 1 from jsonb_array_elements(current_setting('test.catalog')::jsonb -> 'places') p
  where p ->> 'slug' = 'plaza-de-africa');
select 'los comercios llevan su ventaja', (select p -> 'shop' -> 'perk' ->> 'text' from jsonb_array_elements(current_setting('test.catalog')::jsonb -> 'places') p
  where p ->> 'slug' = 'tienda-prueba') = 'Café gratis';
select 'salen las campañas', current_setting('test.catalog')::jsonb -> 'campaigns' -> 0 @> '{"slug":"campana-prueba","distinctShops":3,"rubros":["cafe"],"prize":"Premio"}';
-- Si se reescribe city_catalog() y se cae un campo, se nota aquí (los del tipo Place de src/lib/types.ts).
select 'cada sitio lleva todos los campos', bool_and(p ?& array['slug', 'kind', 'status', 'name', 'neighborhood', 'categories', 'location', 'summary',
  'description', 'tip', 'indoor', 'bestWithWind', 'checkInRadius', 'startsAt', 'endsAt', 'venue', 'hours', 'series', 'photo', 'howTo', 'more', 'sources', 'shop'])
  from jsonb_array_elements(current_setting('test.catalog')::jsonb -> 'places') p;
select 'no ve quién recomienda', count(*) = 0 from public.recommendations;
select 'sí ve cuántas personas recomiendan', count(*) = 1 from public.place_recommendation_counts;
reset role;

-- Con sesión: solo mis recomendaciones.
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333331', false);
set role authenticated;
select 'solo las mías', count(*) = 1 from public.recommendations;
select 'la lista pública funciona con sesión', jsonb_array_length(public.city_catalog('ceuta') -> 'places') > 30;
reset role;

-- Contador de fichas: una por visitante, sitio y día.
set role anon;
select set_config('request.headers', '{"cf-connecting-ip":"203.0.113.1","x-forwarded-for":"1.1.1.1"}', false);
select public.count_place_view('catedral') from generate_series(1, 50);
select set_config('request.headers', '{"cf-connecting-ip":"203.0.113.1","x-forwarded-for":"2.2.2.2"}', false);
select public.count_place_view('catedral');
select set_config('request.headers', '{"cf-connecting-ip":"203.0.113.2"}', false);
select public.count_place_view('catedral');
select public.count_place_view('murallas-reales');
reset role;
select '52 aperturas de 2 visitantes son 2', views = 2 from public.place_views v join public.places p on p.id = v.place_id where p.slug = 'catedral';
select 'la IP no está guardada', not exists (select 1 from public.place_view_seen where encode(visitor, 'escape') like '%203.0.113%');
-- Al empezar otro día se borran la clave y las huellas del anterior.
update public.place_view_salts set day = day - 1;
update public.place_view_seen set day = day - 1;
select public.count_place_view('catedral');
select 'lo de ayer se borra', (select count(*) = 1 from public.place_view_salts) and (select count(*) = 1 from public.place_view_seen);
set role anon;
do $$ begin
  perform 1 from public.place_view_seen;
  if found then raise exception 'anon lee las huellas'; end if;
end $$;
reset role;
