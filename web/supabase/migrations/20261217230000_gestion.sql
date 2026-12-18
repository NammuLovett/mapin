-- Vista de gestión (backoffice) para Mapin y para las instituciones de cada ciudad.
-- Diseño en docs/gestion.md.
--
-- Roles:
--   * Admin Mapin: profiles.role = 'admin'. Ve y edita todas las ciudades, ve personas y gestiona el equipo.
--   * Editor: city_staff.role = 'editor'. Edita sitios y eventos de SU ciudad y ve sus estadísticas.
--   * Solo lectura: city_staff.role = 'lector'. Ve sitios, eventos y estadísticas de su ciudad, sin tocar nada.
-- Una sola base de datos para todas las ciudades: lo que ve cada uno lo decide RLS con can_read_city()
-- y can_edit_city(). Nadie borra sitios desde aquí: se archivan (status 'archived').
--
-- Estadísticas: las mismas reglas que institution_report(). Solo cuenta quien ha dado permiso de
-- análisis, todo va agregado, y una casilla con menos de 10 personas distintas no se enseña.
-- Las fichas vistas son un contador anónimo y salen siempre.

-- ---------------------------------------------------------------------------
-- 1. Roles por ciudad
-- ---------------------------------------------------------------------------
create type public.staff_role as enum ('editor', 'lector');

create table public.city_staff (
  user_id uuid not null references auth.users on delete cascade,
  city_id uuid not null references public.cities on delete cascade,
  role public.staff_role not null,
  -- Para quién trabaja, tal como se enseña: «Servicios Turísticos».
  organization text check (char_length(organization) <= 80),
  granted_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, city_id)
);
alter table public.city_staff enable row level security;

create function public.is_superadmin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- 'admin', 'editor', 'lector' o null si no tiene acceso a esa ciudad.
create function public.staff_role_in(p_city uuid) returns text
language sql stable security definer set search_path = public as $$
  select case
    when public.is_superadmin() then 'admin'
    else (select s.role::text from public.city_staff s where s.user_id = auth.uid() and s.city_id = p_city)
  end;
$$;

create function public.can_read_city(p_city uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.staff_role_in(p_city) is not null;
$$;

create function public.can_edit_city(p_city uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.staff_role_in(p_city) in ('admin', 'editor'), false);
$$;

create policy "mi acceso" on public.city_staff for select using (user_id = auth.uid() or public.is_superadmin());

-- Lo mismo por RLS para quien use las tablas directamente: cada uno solo su ciudad.
create policy "equipo de la ciudad lee todo" on public.places for select using (public.can_read_city(city_id));
create policy "editores de la ciudad crean" on public.places for insert with check (public.can_edit_city(city_id));
create policy "editores de la ciudad editan" on public.places for update
  using (public.can_edit_city(city_id)) with check (public.can_edit_city(city_id));
create policy "editores de la ciudad clasifican" on public.place_categories for all
  using (exists (select 1 from public.places p where p.id = place_id and public.can_edit_city(p.city_id)))
  with check (exists (select 1 from public.places p where p.id = place_id and public.can_edit_city(p.city_id)));

-- ---------------------------------------------------------------------------
-- 2. Sitios y eventos: forma común, guardar e historial de cambios
-- ---------------------------------------------------------------------------
-- Misma forma que el tipo Place del cliente (src/lib/types.ts), más status y updatedAt.
create function public.gestion_place_json(p public.places) returns jsonb
language sql stable security definer set search_path = public, extensions as $$
  select jsonb_build_object(
    'slug', p.slug, 'kind', p.kind, 'status', p.status, 'name', p.name,
    'neighborhood', (select n.slug from public.neighborhoods n where n.id = p.neighborhood_id),
    'categories', coalesce((select jsonb_agg(k.slug order by k.slug) from public.place_categories pc
                            join public.categories k on k.id = pc.category_id where pc.place_id = p.id), '[]'),
    'location', case when p.location is null then null else jsonb_build_object(
        'lat', round(st_y(p.location::geometry)::numeric, 6), 'lng', round(st_x(p.location::geometry)::numeric, 6)) end,
    'summary', p.summary, 'description', p.description,
    'tip', case when p.tip_text is null then null else jsonb_build_object('text', p.tip_text, 'author', p.tip_author) end,
    'indoor', p.indoor, 'bestWithWind', p.best_with_wind, 'checkInRadius', p.check_in_radius,
    'startsAt', p.starts_at, 'endsAt', p.ends_at, 'venue', p.venue, 'hours', p.hours, 'series', p.series,
    'photo', p.photo, 'howTo', p.how_to, 'more', p.more, 'sources', p.sources, 'shop', p.shop,
    'updatedAt', p.updated_at);
$$;
revoke all on function public.gestion_place_json(public.places) from public, anon, authenticated;

create table public.place_edits (
  id bigint generated always as identity primary key,
  place_id uuid not null references public.places on delete cascade,
  city_id uuid not null references public.cities on delete cascade,
  user_id uuid references auth.users on delete set null,
  action text not null check (action in ('create', 'update')),
  -- {"campo": {"from": …, "to": …}}
  changes jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index place_edits_place_idx on public.place_edits (place_id, created_at desc);
alter table public.place_edits enable row level security;
create policy "equipo de la ciudad lee el historial" on public.place_edits for select using (public.can_read_city(city_id));

-- Apunta qué cambió, quién y cuándo. Las cargas de datos sin sesión (seed, scripts) no se apuntan.
create function public.places_audit() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_diff jsonb := '{}';
  k text;
begin
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;
  if auth.uid() is null then
    return new;
  end if;
  v_new := to_jsonb(new) - 'updated_at' - 'created_at' - 'location' - 'id' - 'city_id'
           || jsonb_build_object('location', case when new.location is null then null
                else round(st_y(new.location::geometry)::numeric, 6)::text || ', ' || round(st_x(new.location::geometry)::numeric, 6)::text end);
  if tg_op = 'UPDATE' then
    v_old := to_jsonb(old) - 'updated_at' - 'created_at' - 'location' - 'id' - 'city_id'
             || jsonb_build_object('location', case when old.location is null then null
                  else round(st_y(old.location::geometry)::numeric, 6)::text || ', ' || round(st_x(old.location::geometry)::numeric, 6)::text end);
    for k in select jsonb_object_keys(v_new) loop
      if v_new -> k is distinct from v_old -> k then
        v_diff := v_diff || jsonb_build_object(k, jsonb_build_object('from', v_old -> k, 'to', v_new -> k));
      end if;
    end loop;
    if v_diff = '{}' then
      return new;
    end if;
  end if;
  insert into public.place_edits (place_id, city_id, user_id, action, changes)
  values (new.id, new.city_id, auth.uid(), case when tg_op = 'INSERT' then 'create' else 'update' end, case when tg_op = 'INSERT' then '{}' else v_diff end);
  return new;
end $$;

-- BEFORE para poner updated_at; el insert del historial necesita el id, así que los altas van AFTER.
create trigger places_audit_update before update on public.places
  for each row execute function public.places_audit();
create trigger places_audit_insert after insert on public.places
  for each row execute function public.places_audit();

-- Quién soy en la gestión: admin de Mapin o mis ciudades con su rol.
create function public.gestion_me() returns jsonb
language sql stable security definer set search_path = public, auth as $$
  select jsonb_build_object(
    'email', (select u.email from auth.users u where u.id = auth.uid()),
    'superadmin', public.is_superadmin(),
    'cities', coalesce((
      select jsonb_agg(jsonb_build_object('slug', c.slug, 'name', c.name, 'role', public.staff_role_in(c.id),
                                          'center', jsonb_build_array(c.center_lng, c.center_lat), 'zoom', c.zoom)
                       order by c.name)
      from public.cities c where public.staff_role_in(c.id) is not null), '[]'));
$$;

create function public.gestion_city(p_city text) returns public.cities
language plpgsql stable security definer set search_path = public as $$
declare
  v public.cities;
begin
  select * into v from public.cities where slug = p_city;
  if not found then
    raise exception 'unknown_city' using errcode = '22023';
  end if;
  if not public.can_read_city(v.id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return v;
end $$;
revoke all on function public.gestion_city(text) from public, anon, authenticated;

-- Catálogo para gestionar, con todos los estados (también borradores y archivados).
create function public.gestion_places(p_city text) returns jsonb
language sql stable security definer set search_path = public, extensions as $$
  select coalesce(jsonb_agg(public.gestion_place_json(p) order by p.name), '[]')
  from public.places p where p.city_id = (public.gestion_city(p_city)).id;
$$;

-- Barrios y categorías de la ciudad, para los desplegables del editor.
create function public.gestion_lists(p_city text) returns jsonb
language sql stable security definer set search_path = public as $$
  with c as (select (public.gestion_city(p_city)).id as id)
  select jsonb_build_object(
    'neighborhoods', coalesce((select jsonb_agg(jsonb_build_object('slug', n.slug, 'name', n.name) order by n.name)
                               from public.neighborhoods n, c where n.city_id = c.id), '[]'),
    'categories', coalesce((select jsonb_agg(jsonb_build_object('slug', k.slug, 'name', k.name) order by k.name)
                            from public.categories k), '[]'));
$$;

-- Crear o guardar un sitio o evento. El slug no cambia una vez creado (lo usan enlaces y carteles).
create function public.gestion_save_place(p_city text, p_place jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_city public.cities := public.gestion_city(p_city);
  v_slug text := p_place ->> 'slug';
  v_kind public.place_kind := (p_place ->> 'kind')::public.place_kind;
  v_lat double precision := (p_place -> 'location' ->> 'lat')::double precision;
  v_lng double precision := (p_place -> 'location' ->> 'lng')::double precision;
  v_loc extensions.geography;
  v_hood uuid;
  v_id uuid;
  v_row public.places;
begin
  if not public.can_edit_city(v_city.id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if v_slug is null or v_slug !~ '^[a-z0-9-]{2,80}$' then
    raise exception 'bad_slug' using errcode = '22023';
  end if;
  if coalesce(trim(p_place ->> 'name'), '') = '' then
    raise exception 'name_required' using errcode = '22023';
  end if;
  if v_lat is not null and v_lng is not null then
    v_loc := st_setsrid(st_makepoint(v_lng, v_lat), 4326)::geography;
    -- Un clic de más en el mapa no puede mandar un sitio a otro país.
    if st_distance(v_loc, st_setsrid(st_makepoint(v_city.center_lng, v_city.center_lat), 4326)::geography) > 40000 then
      raise exception 'too_far_from_city' using errcode = '22023';
    end if;
  elsif v_kind <> 'custom' then
    raise exception 'location_required' using errcode = '22023';
  end if;
  if v_kind = 'event' and not coalesce((p_place ->> 'endsAt')::timestamptz > (p_place ->> 'startsAt')::timestamptz, false) then
    raise exception 'event_dates_required' using errcode = '22023';
  end if;
  select n.id into v_hood from public.neighborhoods n where n.city_id = v_city.id and n.slug = p_place ->> 'neighborhood';

  select id into v_id from public.places where city_id = v_city.id and slug = v_slug;
  if v_id is null then
    insert into public.places (city_id, slug, kind, status, name, location, starts_at, ends_at, created_by)
    values (v_city.id, v_slug, v_kind, 'pending', trim(p_place ->> 'name'), v_loc,
            (p_place ->> 'startsAt')::timestamptz, (p_place ->> 'endsAt')::timestamptz, auth.uid())
    returning id into v_id;
  end if;

  update public.places set
    status = coalesce((p_place ->> 'status')::public.place_status, status),
    name = trim(p_place ->> 'name'),
    neighborhood_id = v_hood,
    location = v_loc,
    summary = coalesce(p_place ->> 'summary', ''),
    description = coalesce(p_place ->> 'description', ''),
    tip_text = nullif(trim(p_place -> 'tip' ->> 'text'), ''),
    tip_author = nullif(trim(p_place -> 'tip' ->> 'author'), ''),
    indoor = coalesce((p_place ->> 'indoor')::boolean, false),
    best_with_wind = (p_place ->> 'bestWithWind')::public.wind_name,
    check_in_radius = coalesce((p_place ->> 'checkInRadius')::int, 80),
    starts_at = (p_place ->> 'startsAt')::timestamptz,
    ends_at = (p_place ->> 'endsAt')::timestamptz,
    venue = nullif(trim(p_place ->> 'venue'), ''),
    hours = nullif(trim(p_place ->> 'hours'), ''),
    how_to = nullif(trim(p_place ->> 'howTo'), ''),
    more = nullif(trim(p_place ->> 'more'), ''),
    sources = coalesce(p_place -> 'sources', '[]')
  where id = v_id;

  if p_place ? 'categories' then
    delete from public.place_categories where place_id = v_id;
    insert into public.place_categories (place_id, category_id)
    select v_id, k.id from public.categories k
    where k.slug in (select jsonb_array_elements_text(p_place -> 'categories'));
  end if;

  select * into v_row from public.places where id = v_id;
  return public.gestion_place_json(v_row);
end $$;

create function public.gestion_place_history(p_city text, p_slug text) returns jsonb
language sql stable security definer set search_path = public, auth as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'at', e.created_at, 'action', e.action, 'by', coalesce(u.email, 'Mapin'), 'changes', e.changes)
      order by e.created_at desc), '[]')
  from public.place_edits e
  join public.places p on p.id = e.place_id
  left join auth.users u on u.id = e.user_id
  where p.city_id = (public.gestion_city(p_city)).id and p.slug = p_slug;
$$;

-- ---------------------------------------------------------------------------
-- 3. Estadísticas agregadas
-- ---------------------------------------------------------------------------
-- Cada visita de quien ha consentido: las vueltas a sitios fijos (place_visits, una por día) y el sello
-- de eventos, costumbres y comercios (que no tienen visitas repetidas).
create view public.analytics_visits as
  select v.user_id as person, p.city_id, p.id as place_id, p.neighborhood_id, v.created_at,
         pr.visitor_type, pr.home_country, pr.age_band
  from public.place_visits v
  join public.places p on p.id = v.place_id
  left join public.profiles pr on pr.id = v.user_id
  where public.has_consent(v.user_id, 'usage_profile')
  union all
  select ci.user_id, p.city_id, p.id, p.neighborhood_id, ci.created_at,
         pr.visitor_type, pr.home_country, pr.age_band
  from public.check_ins ci
  join public.places p on p.id = ci.place_id
  left join public.profiles pr on pr.id = ci.user_id
  where p.kind not in ('fixed', 'community') and public.has_consent(ci.user_id, 'usage_profile');
revoke all on public.analytics_visits from anon, authenticated;

-- p_bucket: 'day', 'week' (empieza en lunes) o 'month'. Periodo máximo de dos años.
-- Casilla con menos de k personas: sus números salen a null. Perfiles: lo que no llega a k se suma en «otros».
create function public.gestion_stats(p_city text, p_from date, p_to date, p_bucket text default 'day') returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_city public.cities := public.gestion_city(p_city);
  v_k constant integer := 10;
  v_res jsonb;
begin
  if p_to < p_from or p_to - p_from > 731 then
    raise exception 'bad_period' using errcode = '22023';
  end if;
  if p_bucket not in ('day', 'week', 'month') then
    raise exception 'bad_bucket' using errcode = '22023';
  end if;

  with
  act as (
    select a.person, a.place_id, a.neighborhood_id, a.created_at at time zone 'Europe/Madrid' as local_at,
           a.visitor_type, a.home_country, a.age_band
    from public.analytics_visits a
    where a.city_id = v_city.id
      and (a.created_at at time zone 'Europe/Madrid')::date between p_from and p_to
  ),
  per_person as (select distinct on (person) person, visitor_type, home_country, age_band from act order by person),
  people as (select count(distinct person) as n from act),
  runs as (
    select rr.user_id, rr.started_at, rr.finished_at from public.route_runs rr
    join public.collections co on co.id = rr.collection_id
    where co.city_id = v_city.id and public.has_consent(rr.user_id, 'usage_profile')
  ),
  started as (select count(*) as n, count(distinct user_id) as p from runs
              where (started_at at time zone 'Europe/Madrid')::date between p_from and p_to),
  finished as (select count(*) as n, count(distinct user_id) as p from runs
               where (finished_at at time zone 'Europe/Madrid')::date between p_from and p_to),
  series as (
    select date_trunc(p_bucket, local_at)::date as k, count(distinct person) as people, count(*) as visits
    from act group by 1
  ),
  by_place as (
    select p.slug, count(distinct a.person) as people, count(*) as visits
    from act a join public.places p on p.id = a.place_id group by p.slug
  ),
  by_hood as (
    select n.slug, count(distinct a.person) as people, count(*) as visits
    from act a join public.neighborhoods n on n.id = a.neighborhood_id group by n.slug
  ),
  by_weekday as (select extract(isodow from local_at)::int as k, count(distinct person) as people from act group by 1),
  by_daypart as (
    select case when extract(hour from local_at) < 6 then 'noche'
                when extract(hour from local_at) < 12 then 'manana'
                when extract(hour from local_at) < 16 then 'mediodia'
                when extract(hour from local_at) < 21 then 'tarde'
                else 'noche' end as k,
           count(distinct person) as people
    from act group by 1
  ),
  views as (
    select p.slug, sum(v.views)::int as views from public.place_views v
    join public.places p on p.id = v.place_id
    where p.city_id = v_city.id and v.day between p_from and p_to group by p.slug
  ),
  dims as (
    select 'visitorType' as dim, coalesce(visitor_type::text, 'sin_dato') as k, count(*) as people from per_person group by 2
    union all
    select 'country', coalesce(home_country, 'sin_dato'), count(*) from per_person group by 2
    union all
    select 'age', coalesce(age_band::text, 'sin_dato'), count(*) from per_person group by 2
  ),
  dims_k as (
    select dim, k, people from dims where people >= v_k
    union all
    select dim, 'otros', sum(people)::bigint from dims where people < v_k group by dim having sum(people) >= v_k
  )
  select jsonb_build_object(
    'k', v_k,
    'from', p_from, 'to', p_to, 'bucket', p_bucket,
    'totals', jsonb_build_object(
      'people', case when (select n from people) >= v_k then (select n from people) end,
      'visits', case when (select n from people) >= v_k then (select count(*) from act) end,
      'returning', case when (select n from people) >= v_k then (
          select count(*) from (select person from act group by person having count(distinct local_at::date) >= 2) r) end,
      'views', (select coalesce(sum(views), 0) from views),
      'routesStarted', case when (select p from started) >= v_k then (select n from started) end,
      'routesFinished', case when (select p from finished) >= v_k then (select n from finished) end),
    'series', coalesce((select jsonb_agg(jsonb_build_object(
        'key', k,
        'people', case when people >= v_k then people end,
        'visits', case when people >= v_k then visits end) order by k) from series), '[]'),
    'places', coalesce((select jsonb_agg(jsonb_build_object(
        'slug', slug,
        'people', case when people >= v_k then people end,
        'visits', case when people >= v_k then visits end)) from by_place), '[]'),
    'neighborhoods', coalesce((select jsonb_agg(jsonb_build_object(
        'slug', slug,
        'people', case when people >= v_k then people end,
        'visits', case when people >= v_k then visits end)) from by_hood), '[]'),
    'weekdays', coalesce((select jsonb_agg(jsonb_build_object('key', k::text, 'people', case when people >= v_k then people end) order by k)
                          from by_weekday), '[]'),
    'dayparts', coalesce((select jsonb_agg(jsonb_build_object('key', k, 'people', case when people >= v_k then people end))
                          from by_daypart), '[]'),
    'views', coalesce((select jsonb_agg(jsonb_build_object('slug', slug, 'views', views)) from views), '[]'),
    'visitorTypes', coalesce((select jsonb_agg(jsonb_build_object('key', k, 'people', people) order by people desc)
                              from dims_k where dim = 'visitorType'), '[]'),
    'countries', coalesce((select jsonb_agg(jsonb_build_object('key', k, 'people', people) order by people desc)
                           from dims_k where dim = 'country'), '[]'),
    'ages', coalesce((select jsonb_agg(jsonb_build_object('key', k, 'people', people) order by k)
                      from dims_k where dim = 'age'), '[]')
  ) into v_res;
  return v_res;
end $$;

-- ---------------------------------------------------------------------------
-- 4. Solo Admin Mapin: personas y equipo
-- ---------------------------------------------------------------------------
-- Listado de cuentas para soporte (borrar, ayudar). Sin datos de perfil: esos solo van agregados.
create function public.gestion_people(p_search text default null, p_limit int default 50, p_offset int default 0)
returns jsonb
language plpgsql stable security definer set search_path = public, auth as $$
declare
  v_res jsonb;
begin
  if not public.is_superadmin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  with base as (
    select u.id, u.email, u.is_anonymous, u.created_at, u.last_sign_in_at,
           (select count(*) from public.check_ins ci where ci.user_id = u.id) as stamps,
           (select max(v.created_at) from public.place_visits v where v.user_id = u.id) as last_visit,
           public.has_consent(u.id, 'usage_profile') as consent
    from auth.users u
  ),
  filtered as (
    select * from base
    where p_search is null or trim(p_search) = ''
       or email ilike '%' || trim(p_search) || '%' or id::text like lower(trim(p_search)) || '%'
  )
  select jsonb_build_object(
    'total', (select count(*) from base),
    'accounts', (select count(*) from base where not coalesce(is_anonymous, false)),
    'anonymous', (select count(*) from base where coalesce(is_anonymous, false)),
    'consented', (select count(*) from base where consent),
    'matches', (select count(*) from filtered),
    'rows', coalesce((select jsonb_agg(jsonb_build_object(
        'id', id, 'email', email, 'anonymous', coalesce(is_anonymous, false), 'createdAt', created_at,
        'lastSeen', greatest(last_sign_in_at, last_visit), 'stamps', stamps, 'consent', consent))
      from (select * from filtered order by created_at desc limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0)) f), '[]')
  ) into v_res;
  return v_res;
end $$;

create function public.gestion_staff() returns jsonb
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_superadmin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('email', u.email, 'city', c.slug, 'cityName', c.name, 'role', s.role,
                                        'organization', s.organization, 'createdAt', s.created_at)
                     order by c.name, u.email)
    from public.city_staff s join auth.users u on u.id = s.user_id join public.cities c on c.id = s.city_id), '[]');
end $$;

-- Dar o cambiar acceso. La persona tiene que haber entrado antes una vez con su correo.
create function public.gestion_grant(p_email text, p_city text, p_role public.staff_role, p_organization text default null)
returns void
language plpgsql volatile security definer set search_path = public, auth as $$
declare
  v_user uuid;
  v_city uuid;
begin
  if not public.is_superadmin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select id into v_user from auth.users where lower(email) = lower(trim(p_email));
  if v_user is null then
    raise exception 'no_such_user' using errcode = '22023';
  end if;
  select id into v_city from public.cities where slug = p_city;
  if v_city is null then
    raise exception 'unknown_city' using errcode = '22023';
  end if;
  insert into public.city_staff (user_id, city_id, role, organization, granted_by)
  values (v_user, v_city, p_role, nullif(trim(p_organization), ''), auth.uid())
  on conflict (user_id, city_id) do update
    set role = excluded.role, organization = excluded.organization, granted_by = excluded.granted_by;
end $$;

create function public.gestion_revoke(p_email text, p_city text) returns void
language plpgsql volatile security definer set search_path = public, auth as $$
begin
  if not public.is_superadmin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.city_staff s
  using auth.users u, public.cities c
  where s.user_id = u.id and s.city_id = c.id and lower(u.email) = lower(trim(p_email)) and c.slug = p_city;
end $$;

-- ---------------------------------------------------------------------------
-- Permisos: nada para anónimos; con sesión, cada función comprueba el rol por dentro.
-- ---------------------------------------------------------------------------
revoke all on function public.is_superadmin() from public, anon;
revoke all on function public.staff_role_in(uuid) from public, anon;
revoke all on function public.can_read_city(uuid) from public, anon;
revoke all on function public.can_edit_city(uuid) from public, anon;
revoke all on function public.places_audit() from public, anon, authenticated;
grant execute on function public.is_superadmin() to authenticated;
grant execute on function public.staff_role_in(uuid) to authenticated;
grant execute on function public.can_read_city(uuid) to authenticated;
grant execute on function public.can_edit_city(uuid) to authenticated;

revoke all on function public.gestion_me() from public, anon;
revoke all on function public.gestion_places(text) from public, anon;
revoke all on function public.gestion_lists(text) from public, anon;
revoke all on function public.gestion_save_place(text, jsonb) from public, anon;
revoke all on function public.gestion_place_history(text, text) from public, anon;
revoke all on function public.gestion_stats(text, date, date, text) from public, anon;
revoke all on function public.gestion_people(text, int, int) from public, anon;
revoke all on function public.gestion_staff() from public, anon;
revoke all on function public.gestion_grant(text, text, public.staff_role, text) from public, anon;
revoke all on function public.gestion_revoke(text, text) from public, anon;
grant execute on function public.gestion_me() to authenticated;
grant execute on function public.gestion_places(text) to authenticated;
grant execute on function public.gestion_lists(text) to authenticated;
grant execute on function public.gestion_save_place(text, jsonb) to authenticated;
grant execute on function public.gestion_place_history(text, text) to authenticated;
grant execute on function public.gestion_stats(text, date, date, text) to authenticated;
grant execute on function public.gestion_people(text, int, int) to authenticated;
grant execute on function public.gestion_staff() to authenticated;
grant execute on function public.gestion_grant(text, text, public.staff_role, text) to authenticated;
grant execute on function public.gestion_revoke(text, text) to authenticated;
