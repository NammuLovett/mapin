-- Prueba de humo de perfil, derechos e informes agregados (tras migraciones y seed).
\set ON_ERROR_STOP 1
-- 12 personas: 11 consienten, 1 no. Todas sellan dos sitios del mismo barrio el mismo día.
insert into auth.users (id, is_anonymous)
select ('00000000-0000-0000-0000-' || lpad(g::text, 12, '0'))::uuid, g % 2 = 0 from generate_series(1, 12) g;
insert into public.consents (user_id, purpose, granted, policy_version)
select id, 'usage_profile', true, 'test' from auth.users where id <> '00000000-0000-0000-0000-000000000012';
insert into public.check_ins (user_id, place_id, method, created_at)
select u.id, p.id, 'gps', timestamptz '2026-12-10 10:00+01' + (row_number() over (partition by u.id order by p.slug)) * interval '1 hour'
from auth.users u
cross join (select p.* from public.places p join public.neighborhoods n on n.id = p.neighborhood_id
            where p.status = 'published' order by n.slug, p.slug limit 2) p;
update public.profiles set visitor_type = 'visitor', home_country = 'ES', home_region = '01', age_band = '18-24';

select 'perfil sin consentimiento no guarda estadísticas',
  (select visitor_type is null from public.profiles where id = '00000000-0000-0000-0000-000000000012');
select 'perfil con consentimiento sí',
  (select visitor_type = 'visitor' from public.profiles where id = '00000000-0000-0000-0000-000000000001');

select 'k mínimo 10 aunque se pida 2', (public.institution_report('ceuta', '2026-12-01', '2026-12-31', 'prueba', 2)->>'k')::int = 10;
select 'cuenta solo a quien consiente',
  (public.institution_report('ceuta', '2026-12-01', '2026-12-31', 'prueba')->'summary'->>'people')::int = 11;
select 'sitios con 11 personas salen',
  jsonb_array_length(public.institution_report('ceuta', '2026-12-01', '2026-12-31', 'prueba')->'places') = 2;
select 'edades salen agregadas',
  public.institution_report('ceuta', '2026-12-01', '2026-12-31', 'prueba')->'age_bands' @> '[{"age_band":"18-24","people":11}]';
select 'registro de entregas', count(*) = 4 from public.report_exports;

-- Si una persona retira el consentimiento, quedan 10: sigue saliendo. Con dos, 9: se oculta todo.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
select public.set_consent('usage_profile', false, 'test');
select 'retirar borra los datos de perfil', (select age_band is null from public.profiles where id = auth.uid());
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
select public.set_consent('usage_profile', false, 'test');
select 'con 9 personas no sale nada',
  (public.institution_report('ceuta', '2026-12-01', '2026-12-31', 'prueba')->'places') = '[]'
  and (public.institution_report('ceuta', '2026-12-01', '2026-12-31', 'prueba')->'summary'->>'people') = 'menos de 10';

-- Rutas: se abre y se cierra sola al sellar la última parada.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', false);
select public.start_route((select slug from public.collections where kind = 'express' order by slug limit 1));
insert into public.check_ins (user_id, place_id, method)
select auth.uid(), cp.place_id, 'gps' from public.collection_places cp
where cp.collection_id = (select id from public.collections where kind = 'express' order by slug limit 1)
on conflict do nothing;
select 'ruta terminada', (select finished_at is not null from public.route_runs where user_id = auth.uid());

-- Fichas vistas: contador sin usuario.
select set_config('request.headers', '{"cf-connecting-ip":"203.0.113.1"}', false);
select public.count_place_view('murallas-reales');
select set_config('request.headers', '{"cf-connecting-ip":"203.0.113.2"}', false);
select public.count_place_view('murallas-reales');
select 'contador anónimo', (select views from public.place_views v join public.places p on p.id = v.place_id
  where p.slug = 'murallas-reales') = 2;

-- Descargar mis datos.
select 'exportación completa', public.export_my_data() ?& array['account', 'profile', 'consents', 'check_ins', 'routes', 'likes'];

-- Purga: una cuenta anónima vieja sin actividad se borra; una con correo, no.
insert into auth.users (id, is_anonymous, created_at) values
  ('99999999-0000-0000-0000-000000000001', true, now() - interval '2 years'),
  ('99999999-0000-0000-0000-000000000002', false, now() - interval '2 years');
select 'purga de anónimas abandonadas', public.purge_inactive_anonymous(12) = 1
  and exists (select 1 from auth.users where id = '99999999-0000-0000-0000-000000000002');
