-- Cuentas, actividad e informes para instituciones.
-- Diseño explicado en docs/datos-e-instituciones.md.
--
--  1. Perfil: nombre visible y tres datos opcionales para estadísticas (tipo de visitante, origen y
--     franja de edad). Solo se guardan con el consentimiento de análisis activo; al retirarlo se borran.
--  2. Actividad: gustos (antes solo en el móvil), rutas empezadas/terminadas y contador anónimo de
--     fichas vistas (sin usuario: no es dato personal).
--  3. Derechos: descargar mis datos (art. 15 y 20 RGPD) y purga de cuentas anónimas abandonadas.
--  4. Informes: funciones que devuelven solo totales agregados, de quien ha consentido, con un mínimo
--     de personas por casilla (k). Solo las ejecuta service_role y cada informe queda registrado.

-- ---------------------------------------------------------------------------
-- 1. Perfil
-- ---------------------------------------------------------------------------
create type public.visitor_type as enum ('resident', 'temporary', 'visitor');
create type public.age_band as enum ('14-17', '18-24', '25-34', '35-44', '45-54', '55-64', '65+');

alter table public.profiles
  add column visitor_type public.visitor_type,
  add column home_country text check (home_country ~ '^[A-Z]{2}$'),
  -- Comunidad o ciudad autónoma (código INE 01-19), solo si vive en España.
  add column home_region text check (home_region ~ '^(0[1-9]|1[0-9])$'),
  add column age_band public.age_band,
  add column updated_at timestamptz not null default now(),
  add constraint display_name_length check (char_length(display_name) between 1 and 40),
  add constraint region_only_in_spain check (home_region is null or home_country = 'ES');

-- Los datos para estadísticas solo existen con consentimiento: si no lo hay, no se guardan.
create function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_consent(new.id, 'usage_profile') then
    new.visitor_type := null;
    new.home_country := null;
    new.home_region := null;
    new.age_band := null;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_guard before insert or update on public.profiles
  for each row execute function public.profiles_guard();

-- Retirar el consentimiento borra en el acto los datos de perfil para estadísticas.
create or replace function public.set_consent(
  p_purpose public.consent_purpose,
  p_granted boolean,
  p_policy_version text
) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = '28000';
  end if;
  insert into public.consents (user_id, purpose, granted, policy_version)
  values (auth.uid(), p_purpose, p_granted, p_policy_version);
  if p_purpose = 'usage_profile' and not p_granted then
    update public.profiles
      set visitor_type = null, home_country = null, home_region = null, age_band = null
      where id = auth.uid();
  end if;
end $$;

-- Mi perfil, con el correo de la cuenta (no se puede leer auth.users desde la API).
create view public.my_profile with (security_invoker = true) as
  select p.id, p.display_name, p.visitor_type, p.home_country, p.home_region, p.age_band, p.updated_at
  from public.profiles p
  where p.id = auth.uid();

create function public.my_account() returns jsonb
language sql stable security definer set search_path = public, auth as $$
  select jsonb_build_object('email', u.email, 'is_anonymous', u.is_anonymous, 'created_at', u.created_at)
  from auth.users u where u.id = auth.uid();
$$;

-- ---------------------------------------------------------------------------
-- 2. Actividad
-- ---------------------------------------------------------------------------

-- Gustos que marca la persona («¿Qué te gusta?»). Mismos grupos que src/lib/categories.ts.
create table public.user_likes (
  user_id uuid not null references auth.users on delete cascade,
  category_group text not null check (category_group in ('monumentos', 'museos', 'playas', 'vistas', 'sabores', 'eventos')),
  created_at timestamptz not null default now(),
  primary key (user_id, category_group)
);
alter table public.user_likes enable row level security;
create policy "mis gustos" on public.user_likes for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Rutas guiadas: cuándo se empieza y cuándo se termina (se cierra sola al sellar la última parada).
create table public.route_runs (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  collection_id uuid not null references public.collections on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);
create unique index route_runs_one_open_idx on public.route_runs (user_id, collection_id) where finished_at is null;
alter table public.route_runs enable row level security;
create policy "mis rutas" on public.route_runs for select using (user_id = auth.uid());

create function public.start_route(p_route text, p_city text default 'ceuta') returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  v_col uuid;
begin
  if auth.uid() is null then
    return; -- sin sesión no se registra nada; la ruta funciona igual
  end if;
  select co.id into v_col
  from public.collections co join public.cities c on c.id = co.city_id
  where c.slug = p_city and co.slug = p_route and co.kind = 'express';
  if v_col is null then
    raise exception 'unknown_route' using errcode = '22023';
  end if;
  insert into public.route_runs (user_id, collection_id) values (auth.uid(), v_col)
  on conflict do nothing;
end $$;

create function public.close_route_runs() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.route_runs rr set finished_at = now()
  where rr.user_id = new.user_id and rr.finished_at is null
    and exists (select 1 from public.collection_places cp where cp.collection_id = rr.collection_id and cp.place_id = new.place_id)
    and not exists (
      select 1 from public.collection_places cp
      where cp.collection_id = rr.collection_id
        and not exists (select 1 from public.check_ins ci where ci.user_id = new.user_id and ci.place_id = cp.place_id)
    );
  return new;
end $$;

create trigger check_ins_close_routes after insert on public.check_ins
  for each row execute function public.close_route_runs();

-- Fichas vistas por día. Sin usuario, sin IP: un contador, no un dato personal.
create table public.place_views (
  place_id uuid not null references public.places on delete cascade,
  day date not null default current_date,
  views integer not null default 0,
  primary key (place_id, day)
);
alter table public.place_views enable row level security;
-- Sin políticas: solo se escribe con count_place_view() y solo se lee en los informes.

create function public.count_place_view(p_place text, p_city text default 'ceuta') returns void
language sql volatile security definer set search_path = public as $$
  insert into public.place_views (place_id, day, views)
  select p.id, current_date, 1
  from public.places p join public.cities c on c.id = p.city_id
  where c.slug = p_city and p.slug = p_place and p.status = 'published'
  on conflict (place_id, day) do update set views = public.place_views.views + 1;
$$;

-- ---------------------------------------------------------------------------
-- 3. Derechos de la persona
-- ---------------------------------------------------------------------------

-- Todo lo que Mapin guarda de mí, en un JSON descargable.
create function public.export_my_data() returns jsonb
language plpgsql stable security definer set search_path = public, auth as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not_signed_in' using errcode = '28000';
  end if;
  return jsonb_build_object(
    'generated_at', now(),
    'account', (select jsonb_build_object('id', u.id, 'email', u.email, 'is_anonymous', u.is_anonymous, 'created_at', u.created_at)
                from auth.users u where u.id = v_user),
    'profile', (select to_jsonb(p) - 'id' from public.profiles p where p.id = v_user),
    'consents', coalesce((select jsonb_agg(jsonb_build_object('purpose', purpose, 'granted', granted,
                  'policy_version', policy_version, 'at', created_at) order by created_at)
                from public.consents where user_id = v_user), '[]'),
    'check_ins', coalesce((select jsonb_agg(jsonb_build_object('place', p.slug, 'method', ci.method,
                  'distance_m', ci.distance_m, 'at', ci.created_at) order by ci.created_at)
                from public.check_ins ci join public.places p on p.id = ci.place_id where ci.user_id = v_user), '[]'),
    'stamps', coalesce((select jsonb_agg(jsonb_build_object('stamp', s.slug, 'at', us.awarded_at))
                from public.user_stamps us join public.stamps s on s.id = us.stamp_id where us.user_id = v_user), '[]'),
    'levels', coalesce((select jsonb_agg(jsonb_build_object('city', c.slug, 'rank', ul.rank))
                from public.user_levels ul join public.cities c on c.id = ul.city_id where ul.user_id = v_user), '[]'),
    'likes', coalesce((select jsonb_agg(category_group) from public.user_likes where user_id = v_user), '[]'),
    'routes', coalesce((select jsonb_agg(jsonb_build_object('route', co.slug, 'started_at', rr.started_at, 'finished_at', rr.finished_at))
                from public.route_runs rr join public.collections co on co.id = rr.collection_id where rr.user_id = v_user), '[]'),
    'recommendations', coalesce((select jsonb_agg(jsonb_build_object('place', p.slug, 'tags', r.tags, 'at', r.created_at))
                from public.recommendations r join public.places p on p.id = r.place_id where r.user_id = v_user), '[]'),
    'want_to_go', coalesce((select jsonb_agg(p.slug) from public.want_to_go w join public.places p on p.id = w.place_id
                where w.user_id = v_user), '[]'),
    'reports', coalesce((select jsonb_agg(jsonb_build_object('place', p.slug, 'reason', rp.reason, 'note', rp.note, 'at', rp.created_at))
                from public.reports rp join public.places p on p.id = rp.place_id where rp.user_id = v_user), '[]')
  );
end $$;

-- Cuentas anónimas (sin correo) sin actividad en N meses: se borran con todo lo suyo.
-- Pensado para una tarea programada mensual (pg_cron) con 12 meses.
create function public.purge_inactive_anonymous(p_months integer default 12) returns integer
language plpgsql volatile security definer set search_path = public, auth as $$
declare
  v_n integer;
begin
  with gone as (
    delete from auth.users u
    where u.is_anonymous
      and coalesce(u.last_sign_in_at, u.created_at) < now() - make_interval(months => p_months)
      and not exists (select 1 from public.check_ins ci where ci.user_id = u.id
                      and ci.created_at >= now() - make_interval(months => p_months))
    returning 1
  )
  select count(*) into v_n from gone;
  return v_n;
end $$;

-- ---------------------------------------------------------------------------
-- 4. Informes agregados para instituciones
-- ---------------------------------------------------------------------------
-- Reglas:
--  * Solo cuentan las personas con el consentimiento de análisis activo (has_consent).
--  * Nunca sale una fila con menos de k personas distintas (k mínimo 10, no se puede bajar).
--    Lo que no llega se suma en «otros» o se omite, y el informe dice cuántas casillas se ocultaron.
--  * Sin horas exactas: mes, día de la semana y franja del día.
--  * Sin identificadores, ni siquiera seudónimos.

create table public.report_exports (
  id bigint generated always as identity primary key,
  city_id uuid not null references public.cities,
  period_from date not null,
  period_to date not null,
  k integer not null,
  recipient text not null,
  created_at timestamptz not null default now()
);
alter table public.report_exports enable row level security;
-- Sin políticas: registro interno de qué informe se entregó a quién.

-- Actividad de quien ha consentido, ya sin identidad salvo un número interno para contar personas distintas.
create view public.analytics_activity as
  select
    ci.user_id as person,
    p.city_id,
    p.id as place_id,
    p.neighborhood_id,
    ci.created_at,
    pr.visitor_type,
    pr.home_country,
    pr.home_region,
    pr.age_band
  from public.check_ins ci
  join public.places p on p.id = ci.place_id
  left join public.profiles pr on pr.id = ci.user_id
  where public.has_consent(ci.user_id, 'usage_profile');

revoke all on public.analytics_activity from anon, authenticated;
revoke all on public.analytics_check_ins from anon, authenticated;

create function public.institution_report(
  p_city text,
  p_from date,
  p_to date,
  p_recipient text,
  p_k integer default 10
) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_city public.cities;
  v_k integer := greatest(coalesce(p_k, 10), 10);
  v_to timestamptz := (p_to + 1)::timestamptz;
  v_result jsonb;
begin
  if p_recipient is null or char_length(trim(p_recipient)) = 0 then
    raise exception 'recipient_required' using errcode = '22023';
  end if;
  select * into v_city from public.cities where slug = p_city;
  if not found then
    raise exception 'unknown_city' using errcode = '22023';
  end if;
  if p_to < p_from then
    raise exception 'bad_period' using errcode = '22023';
  end if;

  drop table if exists _act;
  create temporary table _act on commit drop as
    select * from public.analytics_activity a
    where a.city_id = v_city.id and a.created_at >= p_from::timestamptz and a.created_at < v_to;

  with
  people as (select count(distinct person) as n from _act),
  summary as (
    select jsonb_build_object(
      'people', (select n from people),
      'visits', (select count(*) from _act),
      'returning_people', (select count(*) from (select person from _act group by person
                            having count(distinct (created_at at time zone 'Europe/Madrid')::date) >= 2) r),
      'avg_places_per_person', (select round(avg(c), 1) from (select count(*) c from _act group by person) x)
    ) as j
  ),
  -- Sitios: personas distintas que lo sellaron y fichas vistas (contador anónimo).
  places as (
    select p.slug, n.slug as neighborhood, count(distinct a.person) as people,
           (select coalesce(sum(v.views), 0) from public.place_views v
             where v.place_id = p.id and v.day between p_from and p_to) as views
    from _act a join public.places p on p.id = a.place_id
    left join public.neighborhoods n on n.id = p.neighborhood_id
    group by p.id, p.slug, n.slug
  ),
  hoods as (
    select n.slug as neighborhood, to_char(a.created_at at time zone 'Europe/Madrid', 'YYYY-MM') as month,
           count(distinct a.person) as people
    from _act a join public.neighborhoods n on n.id = a.neighborhood_id
    group by 1, 2
  ),
  times as (
    select extract(isodow from a.created_at at time zone 'Europe/Madrid')::int as weekday,
           case
             when extract(hour from a.created_at at time zone 'Europe/Madrid') < 6 then 'noche'
             when extract(hour from a.created_at at time zone 'Europe/Madrid') < 12 then 'mañana'
             when extract(hour from a.created_at at time zone 'Europe/Madrid') < 16 then 'mediodía'
             when extract(hour from a.created_at at time zone 'Europe/Madrid') < 21 then 'tarde'
             else 'noche'
           end as daypart,
           count(distinct a.person) as people
    from _act a group by 1, 2
  ),
  -- Perfil de quien visita: cada dimensión por separado (cruzarlas reduce el anonimato).
  per_person as (
    select distinct on (person) person, visitor_type, home_country, home_region, age_band from _act
  ),
  origin as (
    select coalesce(visitor_type::text, 'sin_dato') as visitor_type, count(*) as people from per_person group by 1
  ),
  countries as (
    select coalesce(home_country, 'sin_dato') as country, count(*) as people from per_person group by 1
  ),
  regions as (
    select home_region as region, count(*) as people from per_person where home_country = 'ES' group by 1
  ),
  ages as (
    select coalesce(age_band::text, 'sin_dato') as age_band, count(*) as people from per_person group by 1
  ),
  -- Flujos: de qué barrio a qué barrio se pasa el mismo día (sello siguiente de la misma persona).
  seq as (
    select person, neighborhood_id,
           lead(neighborhood_id) over w as next_hood,
           (created_at at time zone 'Europe/Madrid')::date as d,
           (lead(created_at) over w at time zone 'Europe/Madrid')::date as next_d
    from _act where neighborhood_id is not null
    window w as (partition by person order by created_at)
  ),
  flows as (
    select n1.slug as from_hood, n2.slug as to_hood, count(distinct s.person) as people
    from seq s
    join public.neighborhoods n1 on n1.id = s.neighborhood_id
    join public.neighborhoods n2 on n2.id = s.next_hood
    where s.next_hood is not null and s.next_hood <> s.neighborhood_id and s.d = s.next_d
    group by 1, 2
  ),
  routes as (
    select co.slug as route,
           count(distinct rr.user_id) as started,
           count(distinct rr.user_id) filter (where rr.finished_at is not null) as finished
    from public.route_runs rr join public.collections co on co.id = rr.collection_id
    where co.city_id = v_city.id and rr.started_at >= p_from::timestamptz and rr.started_at < v_to
      and public.has_consent(rr.user_id, 'usage_profile')
    group by co.slug
  ),
  likes as (
    select l.category_group, count(*) as people
    from public.user_likes l
    where public.has_consent(l.user_id, 'usage_profile')
      and exists (select 1 from _act a where a.person = l.user_id)
    group by 1
  ),
  -- Interés sin visita: fichas vistas en total (anónimo, sin mínimo porque no hay personas).
  views as (
    select p.slug, sum(v.views) as views
    from public.place_views v join public.places p on p.id = v.place_id
    where p.city_id = v_city.id and v.day between p_from and p_to
    group by p.slug
  )
  select jsonb_build_object(
    'city', v_city.slug,
    'period', jsonb_build_object('from', p_from, 'to', p_to),
    'k', v_k,
    'note', 'Solo personas que aceptaron el análisis de uso. Ninguna casilla con menos de k personas.',
    'summary', case when (select n from people) >= v_k then (select j from summary)
                    else jsonb_build_object('people', 'menos de ' || v_k) end,
    'places', coalesce((select jsonb_agg(to_jsonb(x) order by x.people desc) from places x where x.people >= v_k), '[]'),
    'neighborhoods_by_month', coalesce((select jsonb_agg(to_jsonb(x) order by x.month, x.neighborhood) from hoods x where x.people >= v_k), '[]'),
    'time_patterns', coalesce((select jsonb_agg(to_jsonb(x) order by x.weekday, x.daypart) from times x where x.people >= v_k), '[]'),
    'visitor_type', coalesce((select jsonb_agg(to_jsonb(x)) from origin x where x.people >= v_k), '[]'),
    'countries', coalesce((select jsonb_agg(to_jsonb(x) order by x.people desc) from countries x where x.people >= v_k), '[]')
                 || case when (select coalesce(sum(people), 0) from countries where people < v_k) >= v_k
                         then jsonb_build_array(jsonb_build_object('country', 'otros',
                              'people', (select sum(people) from countries where people < v_k)))
                         else '[]'::jsonb end,
    'spanish_regions', coalesce((select jsonb_agg(to_jsonb(x) order by x.people desc) from regions x where x.people >= v_k), '[]'),
    'age_bands', coalesce((select jsonb_agg(to_jsonb(x)) from ages x where x.people >= v_k), '[]'),
    'flows', coalesce((select jsonb_agg(to_jsonb(x) order by x.people desc) from flows x where x.people >= v_k), '[]'),
    'routes', coalesce((select jsonb_agg(to_jsonb(x)) from routes x where x.started >= v_k), '[]'),
    'likes', coalesce((select jsonb_agg(to_jsonb(x) order by x.people desc) from likes x where x.people >= v_k), '[]'),
    'place_views', coalesce((select jsonb_agg(to_jsonb(x) order by x.views desc) from views x), '[]'),
    'suppressed_cells', (select count(*) from places where people < v_k)
                      + (select count(*) from hoods where people < v_k)
                      + (select count(*) from times where people < v_k)
                      + (select count(*) from flows where people < v_k)
  ) into v_result;

  insert into public.report_exports (city_id, period_from, period_to, k, recipient)
  values (v_city.id, p_from, p_to, v_k, trim(p_recipient));

  return v_result;
end $$;

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------
grant select on public.my_profile to authenticated;
revoke all on function public.my_account from public, anon;
grant execute on function public.my_account to authenticated;
revoke all on function public.start_route from public, anon;
grant execute on function public.start_route to authenticated;
grant execute on function public.count_place_view to anon, authenticated;
revoke all on function public.export_my_data from public, anon;
grant execute on function public.export_my_data to authenticated;
revoke all on function public.purge_inactive_anonymous from public, anon, authenticated;
revoke all on function public.institution_report from public, anon, authenticated;
grant execute on function public.institution_report to service_role;
revoke all on function public.profiles_guard from public, anon, authenticated;
revoke all on function public.close_route_runs from public, anon, authenticated;
