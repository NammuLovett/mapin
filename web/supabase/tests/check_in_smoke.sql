-- Prueba de check_in(): reglas, tope de ritmo y qué días cuentan en las estadísticas.
\set ON_ERROR_STOP 1
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

-- Sella estando justo en el sitio. Devuelve 'ok' o el motivo.
create function pg_temp.sella(p_slug text) returns text language sql as $$
  select case when (r ->> 'ok')::boolean then 'ok' else r ->> 'reason' end
  from (select public.check_in(p_slug, 'gps', null, extensions.st_y(p.location::extensions.geometry), extensions.st_x(p.location::extensions.geometry)) as r
        from public.places p where p.slug = p_slug) x;
$$;
-- Como si hubiera pasado un rato desde todo lo sellado hasta ahora.
create function pg_temp.pasan(p_rato interval) returns void language sql as $$
  update public.check_ins set created_at = created_at - p_rato where user_id = auth.uid();
  update public.place_visits set created_at = created_at - p_rato, visited_on = ((created_at - p_rato) at time zone 'Europe/Madrid')::date
  where user_id = auth.uid();
$$;

select 'el QR no sella', public.check_in('murallas-reales', 'qr', 'cualquiera') ->> 'reason' = 'method_not_allowed';
select 'lejos no sella', public.check_in('plaza-de-africa', 'gps', null, 35.90, -5.314) ->> 'reason' = 'too_far';
select 'sin ubicación no sella', public.check_in('plaza-de-africa', 'gps') ->> 'reason' = 'no_position';
select 'por honor, solo costumbres', public.check_in('catedral', 'honor') ->> 'reason' = 'method_not_allowed';
select 'costumbre por honor', (public.check_in('te-moruno', 'honor') ->> 'ok')::boolean;
select 'evento que no está en marcha', public.check_in('romeria-san-antonio-2027', 'gps', null, 35.8879, -5.3188) ->> 'reason' = 'not_live';
select 'en el sitio sella', pg_temp.sella('plaza-de-africa') = 'ok';
select 'aparece en mis sellos', count(*) = 2 from public.my_check_ins;

-- Velocidad imposible.
select 'al lado, enseguida: vale', pg_temp.sella('santuario-de-africa') = 'ok';
select 'de la plaza al Hacho en un segundo: no', pg_temp.sella('fortaleza-del-hacho') = 'too_fast';
select 'el rechazo no apunta nada', count(*) = 3 from public.my_check_ins;
select 'lo ya sellado hoy no se frena', pg_temp.sella('plaza-de-africa') = 'ok';
select pg_temp.pasan('10 minutes');
select 'diez minutos después: sí', pg_temp.sella('fortaleza-del-hacho') = 'ok';

-- Tope por hora: 15 sellos o visitas. Se rellenan a mano y se prueba el siguiente.
select pg_temp.pasan('2 days');
insert into public.check_ins (user_id, place_id, method, created_at)
select auth.uid(), id, 'gps', now() - interval '30 minutes' from public.places
where kind = 'fixed' and status = 'published' and id not in (select place_id from public.check_ins where user_id = auth.uid())
  and slug <> 'calamocarro' order by slug limit 14;
select 'con 14 en la última hora aún sella', pg_temp.sella('calamocarro') = 'ok';
select 'con 15, no', public.check_in('catedral', 'gps', null, 35.88778, -5.31667) ->> 'reason' = 'too_many';
select pg_temp.pasan('61 minutes');
select 'pasada la hora, vuelve a poder', pg_temp.sella('plaza-de-africa') = 'ok';

-- Tope por día: 40.
insert into public.place_visits (user_id, place_id, method, visited_on, created_at)
select auth.uid(), p.id, 'gps', current_date - 100 - g, now() - interval '5 hours' - g * interval '1 second'
from (select id from public.places where slug = 'catedral') p, generate_series(1, 40) g;
select 'con 40 en un día, no', pg_temp.sella('santuario-de-africa') = 'too_many';

-- Estadísticas: 21 sitios distintos en un día no cuentan; 20, sí.
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111112'), ('11111111-1111-1111-1111-111111111113');
insert into public.consents (user_id, purpose, granted, policy_version)
select id, 'usage_profile', true, 'test' from auth.users where id::text like '%11111111111_' and id <> '11111111-1111-1111-1111-111111111111';
insert into public.check_ins (user_id, place_id, method, created_at)
select '11111111-1111-1111-1111-111111111112', id, 'gps', '2026-12-10 12:00+01' from public.places where kind = 'fixed' order by slug limit 21;
insert into public.check_ins (user_id, place_id, method, created_at)
select '11111111-1111-1111-1111-111111111113', id, 'gps', '2026-12-10 12:00+01' from public.places where kind = 'fixed' order by slug limit 20;
select 'el día imposible no entra en los informes',
  count(*) filter (where person = '11111111-1111-1111-1111-111111111112') = 0
  and count(*) filter (where person = '11111111-1111-1111-1111-111111111113') = 20 from public.analytics_activity;
