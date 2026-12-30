-- Esquema de Mapin, en un solo archivo.
--
-- El 21-12-2026 se unieron aquí las 13 migraciones anteriores (del 12 al 18 de diciembre), que nunca se
-- aplicaron al Supabase real: dos compartían versión y otra no se podía ejecutar dentro de una transacción.
-- A partir de aquí, cada cambio va en una migración nueva: este archivo no se toca una vez aplicado.
--
-- Hay funciones que nombran tablas y columnas de secciones posteriores: por eso no se comprueba su cuerpo al crearlas.
set check_function_bodies = off;

-- ===========================================================================
-- 1. Catálogo, sellos y niveles
-- ===========================================================================
-- Mapin v2 · esquema inicial
-- Lugares (fijos, de comunidad, eventos y costumbres), colecciones, check-ins, sellos,
-- niveles y recomendaciones. Todo con Row Level Security.
--
-- Reglas de negocio que viven aquí (y no en el cliente):
--   * El check-in se valida en el servidor (QR con token secreto o GPS dentro del radio).
--   * Un sello por persona y lugar.
--   * Solo recomienda quien ha hecho check-in; solo cuentan para publicar un sitio de
--     comunidad las recomendaciones de nivel Vecino (rango 3) o superior.
--   * Los tokens de los QR no son legibles desde la API.

create extension if not exists postgis with schema extensions;

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
create type public.place_kind as enum ('fixed', 'community', 'event', 'custom', 'shop');
create type public.place_status as enum ('pending', 'review', 'published', 'stale', 'archived');
create type public.wind_name as enum ('levante', 'poniente');
create type public.check_in_method as enum ('qr', 'gps', 'honor');
create type public.collection_kind as enum ('neighborhood', 'theme', 'express', 'season');
create type public.stamp_kind as enum ('collection', 'event', 'season', 'collective');
create type public.user_role as enum ('user', 'moderator', 'admin');
create type public.report_reason as enum ('closed', 'wrong_data', 'inappropriate');

-- ---------------------------------------------------------------------------
-- Ciudad y catálogo
-- ---------------------------------------------------------------------------
create table public.cities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  center_lng double precision not null,
  center_lat double precision not null,
  zoom real not null default 13,
  aemet_municipio text not null
);

create table public.neighborhoods (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities on delete cascade,
  slug text not null,
  name text not null,
  color text not null default '#FFF1C9',
  unique (city_id, slug)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null
);

create table public.places (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities on delete cascade,
  neighborhood_id uuid references public.neighborhoods on delete set null,
  slug text not null,
  kind public.place_kind not null,
  status public.place_status not null default 'pending',
  name text not null,
  summary text not null default '' check (char_length(summary) <= 160),
  description text not null default '' check (char_length(description) <= 600),
  tip_text text check (char_length(tip_text) <= 200),
  tip_author text,
  location extensions.geography(point, 4326),
  indoor boolean not null default false,
  best_with_wind public.wind_name,
  check_in_radius integer not null default 80 check (check_in_radius between 0 and 500),
  starts_at timestamptz,
  ends_at timestamptz,
  created_by uuid references auth.users on delete set null,
  -- Quien propone un sitio declara si tiene relación con él (dueño, empleado…).
  proposer_is_related boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (city_id, slug),
  constraint event_has_dates check (kind <> 'event' or (starts_at is not null and ends_at is not null and ends_at > starts_at)),
  constraint located_unless_custom check (kind = 'custom' or location is not null)
);
create index places_location_idx on public.places using gist (location);
create index places_city_status_idx on public.places (city_id, status);

create table public.place_categories (
  place_id uuid not null references public.places on delete cascade,
  category_id uuid not null references public.categories on delete cascade,
  primary key (place_id, category_id)
);

-- Token secreto del cartel QR de cada lugar. Sin políticas: solo lo leen funciones
-- security definer y el panel de administración con la service key.
create table public.place_qr_tokens (
  place_id uuid primary key references public.places on delete cascade,
  token text not null default replace(gen_random_uuid()::text, '-', ''),
  rotated_at timestamptz not null default now()
);

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities on delete cascade,
  slug text not null,
  name text not null,
  kind public.collection_kind not null,
  color text not null default '#FFD23F',
  starts_at timestamptz,
  ends_at timestamptz,
  unique (city_id, slug)
);

create table public.collection_places (
  collection_id uuid not null references public.collections on delete cascade,
  place_id uuid not null references public.places on delete cascade,
  position integer not null default 0,
  primary key (collection_id, place_id)
);

-- Niveles por ciudad: los nombres hablan como la ciudad (en Ceuta, "Caballa de honor").
-- requirement: {"completedCollections":1,"distinctNeighborhoods":2,"daysActive":30,"cityCompletion":0.9}
create table public.levels (
  city_id uuid not null references public.cities on delete cascade,
  rank integer not null check (rank >= 1),
  name text not null,
  rule text not null,
  unlocks text not null,
  requirement jsonb not null default '{}',
  primary key (city_id, rank)
);

-- Sellos especiales (además del sello de cada lugar, que es el propio check-in).
create table public.stamps (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities on delete cascade,
  slug text not null,
  name text not null,
  kind public.stamp_kind not null,
  collection_id uuid references public.collections on delete cascade,
  unique (city_id, slug)
);

-- ---------------------------------------------------------------------------
-- Usuarios
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text,
  avatar_url text,
  role public.user_role not null default 'user',
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_moderator() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('moderator', 'admin'));
$$;

create table public.check_ins (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  place_id uuid not null references public.places on delete cascade,
  method public.check_in_method not null,
  distance_m real,
  created_at timestamptz not null default now(),
  unique (user_id, place_id)
);
create index check_ins_place_idx on public.check_ins (place_id, created_at);

create table public.user_stamps (
  user_id uuid not null references auth.users on delete cascade,
  stamp_id uuid not null references public.stamps on delete cascade,
  awarded_at timestamptz not null default now(),
  primary key (user_id, stamp_id)
);

create table public.user_levels (
  user_id uuid not null references auth.users on delete cascade,
  city_id uuid not null references public.cities on delete cascade,
  rank integer not null default 1,
  updated_at timestamptz not null default now(),
  primary key (user_id, city_id)
);

-- "X personas de aquí lo recomiendan". Sin estrellas ni texto libre: etiquetas fijas.
create table public.recommendations (
  user_id uuid not null references auth.users on delete cascade,
  place_id uuid not null references public.places on delete cascade,
  tags text[] not null default '{}' check (tags <@ array['amigos', 'barato', 'vistas', 'tranquilo', 'familia', 'noche']),
  created_at timestamptz not null default now(),
  primary key (user_id, place_id)
);

create table public.want_to_go (
  user_id uuid not null references auth.users on delete cascade,
  place_id uuid not null references public.places on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, place_id)
);

-- Avisos privados al moderador ("está cerrado", "datos erróneos"…). Nunca críticas públicas.
create table public.reports (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  place_id uuid not null references public.places on delete cascade,
  reason public.report_reason not null,
  note text check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
-- Niveles por barrios completos y retos (aprobado por Nammu el 13-12-2026):
-- Turista: primer sello · Explorador: 1 barrio completo · Vecino: 3 barrios completos + 1 reto
-- · Caballa de honor: casi toda Ceuta. Se quitan los 30 días de uso que exigía Vecino.
-- Retos = colecciones que no son barrios (temáticas, exprés, de temporada).
-- Misma regla que src/lib/progress.ts (meetsRequirement). Mantener las dos en sincronía.

create function public.level_for(p_user uuid, p_city uuid) returns integer
language plpgsql stable security definer set search_path = public as $$
declare
  v_completed int;
  v_hoods_done int;
  v_challenges_done int;
  v_hoods int;
  v_days int;
  v_completion real;
  v_rank int := 1;
  l record;
begin
  with done as (
    select c.kind
    from public.collections c
    where c.city_id = p_city
      and exists (select 1 from public.collection_places cp where cp.collection_id = c.id)
      and not exists (
        select 1 from public.collection_places cp
        where cp.collection_id = c.id
          and not exists (select 1 from public.check_ins ci where ci.user_id = p_user and ci.place_id = cp.place_id)
      )
  )
  select count(*),
         count(*) filter (where kind = 'neighborhood'),
         count(*) filter (where kind <> 'neighborhood')
    into v_completed, v_hoods_done, v_challenges_done
  from done;

  select count(distinct p.neighborhood_id) into v_hoods
  from public.check_ins ci join public.places p on p.id = ci.place_id
  where ci.user_id = p_user and p.city_id = p_city and p.neighborhood_id is not null;

  select coalesce(floor(extract(epoch from now() - min(ci.created_at)) / 86400), 0) into v_days
  from public.check_ins ci join public.places p on p.id = ci.place_id
  where ci.user_id = p_user and p.city_id = p_city;

  select coalesce(count(ci.id)::real / nullif(count(*), 0), 0)
    into v_completion
  from public.places p
  left join public.check_ins ci on ci.place_id = p.id and ci.user_id = p_user
  where p.city_id = p_city and p.kind = 'fixed' and p.status = 'published';

  for l in select * from public.levels where city_id = p_city order by rank loop
    exit when coalesce((l.requirement->>'completedNeighborhoods')::int, 0) > v_hoods_done
           or coalesce((l.requirement->>'completedChallenges')::int, 0) > v_challenges_done
           or coalesce((l.requirement->>'completedCollections')::int, 0) > v_completed
           or coalesce((l.requirement->>'distinctNeighborhoods')::int, 0) > v_hoods
           or coalesce((l.requirement->>'daysActive')::int, 0) > v_days
           or coalesce((l.requirement->>'cityCompletion')::real, 0) > v_completion;
    v_rank := l.rank;
  end loop;
  return v_rank;
end $$;

-- check_in(): igual que antes para el primer sello. Si el sitio ya estaba sellado, apunta la visita de hoy.
-- Devuelve además visit_added (se apuntó una visita nueva), visited_today (hoy ya estaba) y visits (total).
-- Ritmo de sellado de una persona: null si es normal, o el motivo por el que no puede sellar ahora.
--   * too_many: ya lleva 15 sellos o visitas en la última hora, o 40 en 24 horas.
--   * too_fast: desde su último sello por GPS en la ciudad ha tenido que ir a más de 120 km/h.
--     A la distancia se le descuentan los dos radios, que es el margen del GPS.
-- Mismos números en src/lib/checkin-rules.ts (modo demo).
create function public.check_in_pace(p_user uuid, p_place public.places) returns text
language plpgsql stable security definer set search_path = public, extensions as $$
declare
  v_hour int;
  v_day int;
  v_gap double precision;
  v_seconds double precision;
begin
  -- «union» quita el doble: el primer sello de un sitio fijo está en las dos tablas con la misma hora.
  select count(*) filter (where e.created_at > now() - interval '1 hour'), count(*) into v_hour, v_day
  from (
    select place_id, created_at from public.check_ins where user_id = p_user and created_at > now() - interval '1 day'
    union
    select place_id, created_at from public.place_visits where user_id = p_user and created_at > now() - interval '1 day'
  ) e;
  if v_hour >= 15 or v_day >= 40 then
    return 'too_many';
  end if;

  if p_place.location is not null then
    select st_distance(p.location, p_place.location) - p.check_in_radius - p_place.check_in_radius,
           extract(epoch from now() - e.created_at)
      into v_gap, v_seconds
    from (
      select place_id, created_at from public.check_ins where user_id = p_user and method = 'gps'
      union
      select place_id, created_at from public.place_visits where user_id = p_user and method = 'gps'
    ) e
    join public.places p on p.id = e.place_id
    where p.city_id = p_place.city_id and p.location is not null
    order by e.created_at desc limit 1;
    if v_gap > v_seconds * 120 / 3.6 then
      return 'too_fast';
    end if;
  end if;
  return null;
end $$;

create function public.check_in(
  p_place text,
  p_method public.check_in_method,
  p_token text default null,
  p_lat double precision default null,
  p_lng double precision default null,
  p_city text default 'ceuta'
) returns jsonb
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_user uuid := auth.uid();
  v_place public.places;
  v_distance real;
  v_existing public.check_ins;
  v_at timestamptz;
  v_new_stamps text[];
  v_rank int;
  v_revisitable boolean;
  v_visits int;
  v_added boolean;
  v_pace text;
begin
  if v_user is null then
    return jsonb_build_object('ok', false, 'reason', 'not_signed_in');
  end if;
  -- De uno en uno por persona: sin esto, muchas peticiones a la vez se saltarían el tope.
  perform pg_advisory_xact_lock(hashtextextended('check_in:' || v_user::text, 0));

  select p.* into v_place
  from public.places p join public.cities c on c.id = p.city_id
  where c.slug = p_city and p.slug = p_place and p.status = 'published';
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'unknown_place');
  end if;

  if v_place.kind = 'event' and not (now() between v_place.starts_at and v_place.ends_at) then
    return jsonb_build_object('ok', false, 'reason', 'not_live');
  end if;

  if p_method = 'qr' then
    return jsonb_build_object('ok', false, 'reason', 'method_not_allowed');
  elsif p_method = 'gps' then
    if v_place.location is null then
      return jsonb_build_object('ok', false, 'reason', 'method_not_allowed');
    end if;
    if p_lat is null or p_lng is null then
      return jsonb_build_object('ok', false, 'reason', 'no_position');
    end if;
    v_distance := st_distance(v_place.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography);
    if v_distance > v_place.check_in_radius then
      return jsonb_build_object('ok', false, 'reason', 'too_far', 'distance', round(v_distance));
    end if;
  elsif p_method = 'honor' then
    if v_place.kind <> 'custom' then
      return jsonb_build_object('ok', false, 'reason', 'method_not_allowed');
    end if;
  end if;

  -- Solo los sitios con lugar fijo llevan contador de visitas, y solo por GPS.
  v_revisitable := v_place.kind in ('fixed', 'community') and p_method = 'gps';

  select * into v_existing from public.check_ins where user_id = v_user and place_id = v_place.id;
  if v_existing.user_id is not null and not v_revisitable then
    return jsonb_build_object('ok', true, 'already_had', true, 'at', v_existing.created_at);
  end if;

  -- El ritmo solo se mira si se va a apuntar algo nuevo.
  if v_existing.user_id is null or not exists (
    select 1 from public.place_visits
    where user_id = v_user and place_id = v_place.id and visited_on = (now() at time zone 'Europe/Madrid')::date
  ) then
    v_pace := public.check_in_pace(v_user, v_place);
    if v_pace is not null then
      return jsonb_build_object('ok', false, 'reason', v_pace);
    end if;
  end if;

  if v_existing.user_id is not null then
    insert into public.place_visits (user_id, place_id, method, distance_m)
    values (v_user, v_place.id, p_method, v_distance)
    on conflict (user_id, place_id, visited_on) do nothing
    returning created_at into v_at;
    v_added := v_at is not null;
    select count(*) into v_visits from public.place_visits where user_id = v_user and place_id = v_place.id;
    return jsonb_build_object(
      'ok', true, 'already_had', true, 'at', coalesce(v_at, now()), 'distance', round(v_distance),
      'visit_added', v_added, 'visited_today', not v_added, 'visits', v_visits
    );
  end if;

  insert into public.check_ins (user_id, place_id, method, distance_m)
  values (v_user, v_place.id, p_method, v_distance)
  returning created_at into v_at;

  if v_revisitable then
    insert into public.place_visits (user_id, place_id, method, distance_m, created_at)
    values (v_user, v_place.id, p_method, v_distance, v_at)
    on conflict do nothing;
  end if;

  -- Sellos de colección que se completan con este check-in.
  with completed as (
    select s.id, s.slug
    from public.stamps s
    join public.collection_places cp on cp.collection_id = s.collection_id and cp.place_id = v_place.id
    where s.kind = 'collection'
      and not exists (
        select 1 from public.collection_places cp2
        where cp2.collection_id = s.collection_id
          and not exists (select 1 from public.check_ins ci where ci.user_id = v_user and ci.place_id = cp2.place_id)
      )
  ), ins as (
    insert into public.user_stamps (user_id, stamp_id)
    select v_user, id from completed
    on conflict do nothing
    returning stamp_id
  )
  select coalesce(array_agg(c.slug), '{}') into v_new_stamps from completed c join ins on ins.stamp_id = c.id;

  v_rank := public.level_for(v_user, v_place.city_id);
  insert into public.user_levels (user_id, city_id, rank) values (v_user, v_place.city_id, v_rank)
  on conflict (user_id, city_id) do update set rank = excluded.rank, updated_at = now();

  return jsonb_build_object(
    'ok', true, 'already_had', false, 'at', v_at,
    'distance', round(v_distance), 'level', v_rank, 'new_stamps', to_jsonb(v_new_stamps),
    'visit_added', v_revisitable, 'visited_today', false, 'visits', case when v_revisitable then 1 else 0 end
  );
end $$;

-- Un sitio de comunidad pasa a revisión al reunir 3 recomendaciones de Vecinos (rango ≥ 3).
create function public.promote_community_place() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_place public.places;
  v_qualified int;
begin
  select * into v_place from public.places where id = new.place_id;
  if v_place.kind <> 'community' or v_place.status <> 'pending' then
    return new;
  end if;
  select count(*) into v_qualified
  from public.recommendations r
  join public.user_levels ul on ul.user_id = r.user_id and ul.city_id = v_place.city_id
  where r.place_id = v_place.id and ul.rank >= 3
    and r.user_id is distinct from v_place.created_by;
  if v_qualified >= 3 then
    update public.places set status = 'review', updated_at = now() where id = v_place.id;
  end if;
  return new;
end $$;

create trigger recommendations_promote after insert on public.recommendations
  for each row execute function public.promote_community_place();

create function public.city_catalog(p_city text) returns jsonb
language sql stable security invoker set search_path = public, extensions as $$
  with c as (select * from public.cities where slug = p_city)
  select jsonb_build_object(
    'city', (select jsonb_build_object(
        'slug', c.slug, 'name', c.name, 'center', jsonb_build_array(c.center_lng, c.center_lat),
        'zoom', c.zoom, 'aemetMunicipio', c.aemet_municipio) from c),
    'neighborhoods', coalesce((select jsonb_agg(jsonb_build_object('slug', n.slug, 'name', n.name, 'color', n.color) order by n.name)
        from public.neighborhoods n join c on c.id = n.city_id), '[]'),
    'categories', coalesce((select jsonb_agg(jsonb_build_object('slug', k.slug, 'name', k.name) order by k.name)
        from public.categories k), '[]'),
    'places', coalesce((select jsonb_agg(jsonb_build_object(
        'slug', p.slug, 'kind', p.kind, 'status', p.status, 'name', p.name,
        'neighborhood', n.slug,
        'categories', coalesce((select jsonb_agg(k.slug) from public.place_categories pc
                                join public.categories k on k.id = pc.category_id where pc.place_id = p.id), '[]'),
        'location', case when p.location is null then null else jsonb_build_object(
            'lat', st_y(p.location::geometry), 'lng', st_x(p.location::geometry)) end,
        'summary', p.summary, 'description', p.description,
        'tip', case when p.tip_text is null then null else jsonb_build_object('text', p.tip_text, 'author', p.tip_author) end,
        'indoor', p.indoor, 'bestWithWind', p.best_with_wind, 'checkInRadius', p.check_in_radius,
        'startsAt', p.starts_at, 'endsAt', p.ends_at, 'venue', p.venue, 'hours', p.hours, 'series', p.series,
        'photo', p.photo, 'howTo', p.how_to, 'more', p.more, 'sources', p.sources, 'shop', p.shop) order by p.name)
        from public.places p join c on c.id = p.city_id
        left join public.neighborhoods n on n.id = p.neighborhood_id
        where p.status = 'published'), '[]'),
    'collections', coalesce((select jsonb_agg(jsonb_build_object(
        'slug', co.slug, 'name', co.name, 'kind', co.kind, 'color', co.color, 'theme', co.theme, 'intro', co.intro,
        'places', coalesce((select jsonb_agg(p.slug order by cp.position) from public.collection_places cp
                            join public.places p on p.id = cp.place_id
                            where cp.collection_id = co.id and p.status = 'published'), '[]')) order by co.kind, co.name)
        from public.collections co join c on c.id = co.city_id), '[]'),
    'levels', coalesce((select jsonb_agg(jsonb_build_object(
        'rank', l.rank, 'name', l.name, 'rule', l.rule, 'unlocks', l.unlocks, 'requirement', l.requirement) order by l.rank)
        from public.levels l join c on c.id = l.city_id), '[]'),
    'campaigns', coalesce((select jsonb_agg(jsonb_build_object(
        'slug', g.slug, 'name', g.name, 'organizer', g.organizer, 'startsAt', g.starts_at, 'endsAt', g.ends_at,
        'distinctShops', g.distinct_shops, 'rubros', to_jsonb(g.rubros), 'prize', g.prize) order by g.starts_at, g.slug)
        from public.campaigns g join c on c.id = g.city_id), '[]')
  );
$$;

-- La cartilla del usuario actual, en la forma del tipo CheckIn.
create view public.my_check_ins with (security_invoker = true) as
  select p.slug as place, ci.method, ci.created_at as at
  from public.check_ins ci join public.places p on p.id = ci.place_id
  where ci.user_id = auth.uid();

-- "X personas de aquí lo recomiendan" (agregado, sin identidades).
create view public.place_recommendation_counts as
  select r.place_id, count(*)::int as total
  from public.recommendations r
  group by r.place_id;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.cities enable row level security;
alter table public.neighborhoods enable row level security;
alter table public.categories enable row level security;
alter table public.places enable row level security;
alter table public.place_categories enable row level security;
alter table public.place_qr_tokens enable row level security;
alter table public.collections enable row level security;
alter table public.collection_places enable row level security;
alter table public.levels enable row level security;
alter table public.stamps enable row level security;
alter table public.profiles enable row level security;
alter table public.check_ins enable row level security;
alter table public.user_stamps enable row level security;
alter table public.user_levels enable row level security;
alter table public.recommendations enable row level security;
alter table public.want_to_go enable row level security;
alter table public.reports enable row level security;

-- Catálogo: lectura pública; escritura solo moderadores.
create policy "catálogo legible" on public.cities for select using (true);
create policy "catálogo legible" on public.neighborhoods for select using (true);
create policy "catálogo legible" on public.categories for select using (true);
create policy "catálogo legible" on public.place_categories for select using (true);
create policy "catálogo legible" on public.collections for select using (true);
create policy "catálogo legible" on public.collection_places for select using (true);
create policy "catálogo legible" on public.levels for select using (true);
create policy "catálogo legible" on public.stamps for select using (true);

create policy "lugares publicados o propios" on public.places for select
  using (status = 'published' or created_by = auth.uid() or public.is_moderator());
-- Proponer un sitio de comunidad: solo desde nivel Vecino.
create policy "Vecinos proponen sitios" on public.places for insert to authenticated
  with check (
    kind = 'community' and status = 'pending' and created_by = auth.uid()
    and exists (select 1 from public.user_levels ul where ul.user_id = auth.uid() and ul.city_id = places.city_id and ul.rank >= 3)
  );

create policy "moderadores gestionan" on public.places for all using (public.is_moderator()) with check (public.is_moderator());
create policy "moderadores gestionan" on public.collections for all using (public.is_moderator()) with check (public.is_moderator());
create policy "moderadores gestionan" on public.collection_places for all using (public.is_moderator()) with check (public.is_moderator());
create policy "moderadores gestionan" on public.place_categories for all using (public.is_moderator()) with check (public.is_moderator());

-- Perfil propio.
create policy "perfil propio" on public.profiles for select using (id = auth.uid() or public.is_moderator());
create policy "perfil propio editable" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));

-- Cartilla propia. Los check-ins solo se crean con la función check_in().
create policy "mis check-ins" on public.check_ins for select using (user_id = auth.uid());
create policy "mis sellos" on public.user_stamps for select using (user_id = auth.uid());
create policy "mi nivel" on public.user_levels for select using (user_id = auth.uid());

-- Recomendar exige haber estado.
-- Quién recomienda qué no es público: hacia fuera solo sale el total (place_recommendation_counts).
create policy "mis recomendaciones" on public.recommendations for select to authenticated
  using (user_id = auth.uid() or public.is_moderator());
create policy "solo recomienda quien ha estado" on public.recommendations for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.check_ins ci where ci.user_id = auth.uid() and ci.place_id = recommendations.place_id)
  );
create policy "borrar mi recomendación" on public.recommendations for delete using (user_id = auth.uid());

create policy "mi lista quiero ir" on public.want_to_go for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "avisar" on public.reports for insert to authenticated with check (user_id = auth.uid());
create policy "moderadores leen avisos" on public.reports for select using (public.is_moderator());
create policy "moderadores resuelven avisos" on public.reports for update using (public.is_moderator());

-- Funciones expuestas a la API.
revoke all on function public.check_in from public, anon;
revoke all on function public.check_in_pace from public, anon, authenticated;
grant execute on function public.check_in to authenticated;
grant execute on function public.city_catalog to anon, authenticated;
revoke all on function public.level_for from public, anon, authenticated;

-- ===========================================================================
-- 2. Consentimiento
-- ===========================================================================
-- Consentimiento de análisis de uso y borrado de cuenta.
--  * Separado del servicio: los sellos funcionan sin él.
--  * Nunca premarcado: solo existe si el usuario lo concede.
--  * Revocable: cada cambio es una fila nueva (registro de quién, qué texto y cuándo).
--  * Los datos de análisis solo salen de la vista analytics_check_ins, que filtra por consentimiento
--    y no está expuesta a la API pública (solo service_role).

create type public.consent_purpose as enum ('usage_profile');

create table public.consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  purpose public.consent_purpose not null,
  granted boolean not null,
  policy_version text not null,
  created_at timestamptz not null default now()
);
create index consents_user_purpose_idx on public.consents (user_id, purpose, created_at desc);

alter table public.consents enable row level security;
create policy "mis consentimientos" on public.consents for select using (user_id = auth.uid());
-- Sin política de insert: solo se escribe con set_consent().

-- Estado actual de cada finalidad para el usuario que llama.
create view public.my_consents with (security_invoker = true) as
  select distinct on (purpose) purpose, granted, policy_version, created_at
  from public.consents
  where user_id = auth.uid()
  order by purpose, created_at desc;

-- Retirar el consentimiento borra en el acto los datos de perfil para estadísticas.
create function public.set_consent(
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

create function public.has_consent(p_user uuid, p_purpose public.consent_purpose) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select granted from public.consents
    where user_id = p_user and purpose = p_purpose
    order by created_at desc limit 1
  ), false);
$$;

-- Lo único que puede usarse para estadísticas: check-ins de quien ha consentido, sin identidad.
-- ¿Selló esta persona más de 20 sitios distintos ese día (hora de Ceuta)? Nadie visita tanto en un día: son sellos
-- con ubicación falsa. Conserva sus sellos, pero ese día no entra en ninguna estadística.
create function public.is_unlikely_day(p_user uuid, p_at timestamptz) returns boolean
language sql stable security definer set search_path = public as $$
  select count(distinct e.place_id) > 20
  from (
    select place_id, created_at from public.check_ins where user_id = p_user
    union all
    select place_id, created_at from public.place_visits where user_id = p_user
  ) e
  where e.created_at >= date_trunc('day', p_at at time zone 'Europe/Madrid') at time zone 'Europe/Madrid'
    and e.created_at < (date_trunc('day', p_at at time zone 'Europe/Madrid') + interval '1 day') at time zone 'Europe/Madrid';
$$;

create view public.analytics_check_ins as
  select p.city_id, p.neighborhood_id, ci.place_id, ci.method, date_trunc('hour', ci.created_at) as hour
  from public.check_ins ci
  join public.places p on p.id = ci.place_id
  where public.has_consent(ci.user_id, 'usage_profile') and not public.is_unlikely_day(ci.user_id, ci.created_at);

revoke all on public.analytics_check_ins from anon, authenticated;

-- Borrar mi cuenta: borra el usuario de auth y, en cascada, sellos, niveles, recomendaciones,
-- listas, avisos y consentimientos.
create function public.delete_my_account() returns void
language plpgsql volatile security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = '28000';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.set_consent from public, anon;
grant execute on function public.set_consent to authenticated;
revoke all on function public.delete_my_account from public, anon;
grant execute on function public.delete_my_account to authenticated;
revoke all on function public.has_consent from public, anon, authenticated;
revoke all on function public.is_unlikely_day from public, anon, authenticated;

-- ===========================================================================
-- 3. Fichas: fotos, cómo llegar y fuentes
-- ===========================================================================
-- Fotos con licencia libre, indicaciones («cómo llegar») y fuentes de cada sitio.
-- La foto guarda autor, licencia y enlace al original para enseñar siempre el crédito.

alter table public.places
  add column photo jsonb check (
    photo is null or (photo ? 'src' and photo ? 'author' and photo ? 'license' and photo ? 'licenseUrl' and photo ? 'sourceUrl')
  ),
  add column how_to text check (char_length(how_to) <= 300),
  add column sources jsonb not null default '[]' check (jsonb_typeof(sources) = 'array');

-- ===========================================================================
-- 4. Cuentas, actividad e informes
-- ===========================================================================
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

-- Para contar una vez por visitante, sitio y día. La IP no se guarda: se guarda una huella (sha256) mezclada con una
-- clave al azar que cambia cada día. Al empezar un día se borran la clave y las huellas de los anteriores.
create table public.place_view_salts (
  day date primary key,
  salt bytea not null
);
create table public.place_view_seen (
  day date not null,
  place_id uuid not null references public.places on delete cascade,
  visitor bytea not null,
  primary key (day, place_id, visitor)
);
alter table public.place_view_salts enable row level security;
alter table public.place_view_seen enable row level security;
-- Sin políticas: solo las usa count_place_view().

create function public.count_place_view(p_place text, p_city text default 'ceuta') returns void
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_place uuid;
  v_headers json := nullif(current_setting('request.headers', true), '')::json;
  v_ip text;
  v_salt bytea;
begin
  select p.id into v_place
  from public.places p join public.cities c on c.id = p.city_id
  where c.slug = p_city and p.slug = p_place and p.status = 'published';
  if not found then return; end if;

  -- cf-connecting-ip la pone Cloudflare delante de Supabase; x-forwarded-for la puede inventar quien llama.
  -- Sin ninguna de las dos, todos cuentan como el mismo visitante: mejor quedarse corto que inflar.
  v_ip := coalesce(nullif(v_headers ->> 'cf-connecting-ip', ''),
                   nullif(trim(split_part(coalesce(v_headers ->> 'x-forwarded-for', ''), ',', 1)), ''), 'sin-ip');

  insert into public.place_view_salts (day, salt) values (current_date, gen_random_bytes(32)) on conflict (day) do nothing;
  if found then
    delete from public.place_view_seen where day < current_date;
    delete from public.place_view_salts where day < current_date;
  end if;
  select salt into v_salt from public.place_view_salts where day = current_date;

  insert into public.place_view_seen (day, place_id, visitor)
  values (current_date, v_place, digest(v_salt || convert_to(v_ip, 'UTF8'), 'sha256'))
  on conflict do nothing;
  if found then
    insert into public.place_views (place_id, day, views) values (v_place, current_date, 1)
    on conflict (place_id, day) do update set views = public.place_views.views + 1;
  end if;
end $$;

-- La copia de mis datos incluye las visitas.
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
    'visits', coalesce((select jsonb_agg(jsonb_build_object('place', p.slug, 'day', v.visited_on, 'method', v.method,
                  'distance_m', v.distance_m, 'at', v.created_at) order by v.created_at)
                from public.place_visits v join public.places p on p.id = v.place_id where v.user_id = v_user), '[]'),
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

-- Una cuenta anónima que sigue volviendo a sus sitios no está inactiva.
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
      and not exists (select 1 from public.place_visits v where v.user_id = u.id
                      and v.created_at >= now() - make_interval(months => p_months))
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
  where public.has_consent(ci.user_id, 'usage_profile') and not public.is_unlikely_day(ci.user_id, ci.created_at);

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

-- ===========================================================================
-- 5. Fichas: «Ver más»
-- ===========================================================================
-- «Ver más» de cada sitio: historia, curiosidades y consejos (párrafos separados por una línea en blanco).

alter table public.places
  add column more text check (char_length(more) <= 1500);

-- ===========================================================================
-- 6. Agenda de eventos
-- ===========================================================================
-- Agenda de eventos: dónde es (venue) y el horario tal y como lo publica la fuente (hours).
-- El sello de un evento sigue pasando por check_in(): solo entre starts_at y ends_at y por GPS.

alter table public.places
  add column venue text check (char_length(venue) <= 120),
  add column hours text check (char_length(hours) <= 60);

-- ===========================================================================
-- 7. Sellos con fecha y visitas
-- ===========================================================================
-- Sellos con fecha y contador de visitas (idea de Nammu, 16-12-2026).
--
-- 1. Eventos que se repiten: cada edición es su propio sitio (romeria-san-antonio-2027) y su propio sello.
--    La columna series las agrupa (romeria-san-antonio) para enseñar la fila de años y la racha.
-- 2. Visitas: el primer sello sigue en check_ins y es el único que cuenta para barrios, retos y niveles
--    (level_for no cambia). Cada vuelta a un sitio fijo o de la comunidad queda en place_visits:
--    como mucho una por sitio y día (hora de Ceuta), solo por GPS y pasando por check_in().
--    Misma regla en src/lib/visits.ts y en el modo demo.

alter table public.places
  add column series text check (series ~ '^[a-z0-9-]{1,80}$');
create index places_series_idx on public.places (city_id, series) where series is not null;

create table public.place_visits (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  place_id uuid not null references public.places on delete cascade,
  -- Día en Ceuta: una visita por sitio y día, aunque el móvil tenga otra zona horaria.
  visited_on date not null default (now() at time zone 'Europe/Madrid')::date,
  method public.check_in_method not null,
  distance_m real,
  created_at timestamptz not null default now(),
  unique (user_id, place_id, visited_on)
);
create index place_visits_user_idx on public.place_visits (user_id, created_at);

alter table public.place_visits enable row level security;
-- Solo lectura de lo propio. Las visitas solo se crean con check_in().
create policy "mis visitas" on public.place_visits for select using (user_id = auth.uid());

-- Historial del usuario actual, en la forma del tipo Visit.
create view public.my_visits with (security_invoker = true) as
  select p.slug as place, v.created_at as at
  from public.place_visits v join public.places p on p.id = v.place_id
  where v.user_id = auth.uid();

-- ===========================================================================
-- 8. Comercio local
-- ===========================================================================
-- Comercio local (16-12-2026).
--
-- Principio: nadie paga por salir en el mapa. Los comercios salen por méritos, en una capa aparte,
-- y no cuentan para barrios ni niveles. Lo que ponen ellos es una ventaja para quien los visita.
--
--  - places.kind = 'shop' y places.shop (jsonb): { perk: { text, conditions } | null, purchases, confirmed }.
--  - El sello del comercio es el de siempre: check_in() por GPS (no cambia).
--  - shop_uses: ventaja canjeada ('perk', una vez por persona y comercio) o compra confirmada
--    ('purchase', una al día). La confirma el personal en el móvil del cliente vía use_shop(),
--    que exige el sello de la tienda, estar dentro del radio en ese momento y el PIN de la tienda.
--  - shop_pins: PIN de 4 a 6 cifras por comercio, guardado con bcrypt. Nadie lo puede leer (RLS sin políticas).
--    5 PIN fallidos por persona y comercio en 15 minutos bloquean el canje durante esos 15 minutos.
--  - Canje principal: la tienda abre su mini web (/tienda#t=<token>, con el QR de acceso que le da Mapin),
--    escanea el QR del cliente (cambia cada 10 s y va firmado con un secreto del cliente, shop_wallets)
--    y teclea el importe de la compra, que es obligatorio. shop_scan() lo comprueba todo y guarda el canje.
--    shop_desk_history() le enseña sus canjes (hora, tipo, importe), sin datos de los clientes.
--  - campaigns: campañas tipo «compra en 5 comercios distintos y entras en el sorteo».
--  - shop_use_stats(): recuento agregado por comercio y mes, sin identidades (para la tienda y la Cámara).

create extension if not exists pgcrypto with schema extensions;

alter table public.places
  add column shop jsonb check (shop is null or jsonb_typeof(shop) = 'object');

create type public.shop_use_kind as enum ('perk', 'purchase');

create table public.shop_uses (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  place_id uuid not null references public.places on delete cascade,
  kind public.shop_use_kind not null,
  -- Día en Ceuta: una compra confirmada al día por persona y comercio (canjear la ventaja cuenta como compra).
  day date not null default (now() at time zone 'Europe/Madrid')::date,
  distance_m real,
  -- Importe de la compra en céntimos. Obligatorio: lo teclea la tienda al canjear.
  amount_cents int not null check (amount_cents between 1 and 500000),
  -- 'scan': la tienda escaneó el QR desde su mini web. 'pin': respaldo con el PIN en el móvil del cliente.
  via text not null check (via in ('scan', 'pin')),
  created_at timestamptz not null default now(),
  unique (user_id, place_id, day)
);
create unique index shop_uses_one_perk on public.shop_uses (user_id, place_id) where kind = 'perk';
create index shop_uses_place_idx on public.shop_uses (place_id, created_at);

alter table public.shop_uses enable row level security;
create policy "cada uno ve lo suyo" on public.shop_uses for select using (user_id = auth.uid());
create policy "moderadores leen" on public.shop_uses for select using (public.is_moderator());
-- Sin insert directo: solo use_shop().

-- PIN de cada comercio. Se pone o cambia con set_shop_pin() (solo moderadores). Nunca en seed.sql ni en el repositorio.
create table public.shop_pins (
  place_id uuid primary key references public.places on delete cascade,
  pin_hash text not null,
  updated_at timestamptz not null default now()
);
alter table public.shop_pins enable row level security;
-- Sin políticas: ni siquiera los moderadores leen el hash.

create table public.shop_pin_failures (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  place_id uuid not null references public.places on delete cascade,
  created_at timestamptz not null default now()
);
create index shop_pin_failures_idx on public.shop_pin_failures (user_id, place_id, created_at);
alter table public.shop_pin_failures enable row level security;

create function public.set_shop_pin(p_place text, p_pin text, p_city text default 'ceuta')
returns void
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_place uuid;
begin
  if not public.is_moderator() then
    raise exception 'solo moderadores';
  end if;
  if p_pin !~ '^[0-9]{4,6}$' then
    raise exception 'el PIN son de 4 a 6 cifras';
  end if;
  select p.id into v_place from public.places p join public.cities c on c.id = p.city_id
  where c.slug = p_city and p.slug = p_place and p.kind = 'shop';
  if v_place is null then
    raise exception 'comercio desconocido';
  end if;
  insert into public.shop_pins (place_id, pin_hash) values (v_place, crypt(p_pin, gen_salt('bf')))
  on conflict (place_id) do update set pin_hash = excluded.pin_hash, updated_at = now();
end $$;
revoke all on function public.set_shop_pin(text, text, text) from public, anon;
grant execute on function public.set_shop_pin(text, text, text) to authenticated;

create view public.my_shop_uses with (security_invoker = true) as
  select p.slug as place, su.kind, su.created_at as at, su.amount_cents as "amountCents"
  from public.shop_uses su join public.places p on p.id = su.place_id
  where su.user_id = auth.uid();

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9-]{2,60}$'),
  name text not null check (char_length(name) <= 120),
  organizer text not null check (char_length(organizer) <= 120),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  distinct_shops int not null check (distinct_shops between 1 and 50),
  rubros text[] not null default '{}',
  prize text not null check (char_length(prize) <= 240),
  unique (city_id, slug)
);
alter table public.campaigns enable row level security;
create policy "catálogo legible" on public.campaigns for select using (true);
create policy "moderadores gestionan" on public.campaigns for all using (public.is_moderator()) with check (public.is_moderator());

create function public.use_shop(
  p_place text,
  p_kind public.shop_use_kind,
  p_lat double precision default null,
  p_lng double precision default null,
  p_pin text default null,
  p_amount_cents int default null,
  p_city text default 'ceuta'
) returns jsonb
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_user uuid := auth.uid();
  v_place public.places;
  v_distance real;
  v_at timestamptz;
  v_hash text;
  v_fails int;
begin
  if v_user is null then
    return jsonb_build_object('ok', false, 'reason', 'not_stamped');
  end if;

  select p.* into v_place
  from public.places p join public.cities c on c.id = p.city_id
  where c.slug = p_city and p.slug = p_place and p.status = 'published' and p.kind = 'shop';
  if not found or v_place.shop is null or v_place.location is null then
    return jsonb_build_object('ok', false, 'reason', 'not_shop');
  end if;

  if (p_kind = 'perk' and jsonb_typeof(v_place.shop -> 'perk') is distinct from 'object')
     or (p_kind = 'purchase' and coalesce((v_place.shop ->> 'purchases')::boolean, false) = false) then
    return jsonb_build_object('ok', false, 'reason', 'not_offered');
  end if;

  if not exists (select 1 from public.check_ins where user_id = v_user and place_id = v_place.id) then
    return jsonb_build_object('ok', false, 'reason', 'not_stamped');
  end if;

  if p_lat is null or p_lng is null then
    return jsonb_build_object('ok', false, 'reason', 'no_position');
  end if;
  v_distance := st_distance(v_place.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography);
  if v_distance > v_place.check_in_radius then
    return jsonb_build_object('ok', false, 'reason', 'too_far', 'distance', round(v_distance));
  end if;

  -- PIN de la tienda: lo teclea el personal. Sin PIN correcto no pasa nada, aunque el cliente pulse el botón.
  select count(*) into v_fails from public.shop_pin_failures
  where user_id = v_user and place_id = v_place.id and created_at > now() - interval '15 minutes';
  if v_fails >= 5 then
    return jsonb_build_object('ok', false, 'reason', 'locked');
  end if;
  select pin_hash into v_hash from public.shop_pins where place_id = v_place.id;
  if v_hash is null then
    return jsonb_build_object('ok', false, 'reason', 'no_pin');
  end if;
  if p_pin is null or p_pin !~ '^[0-9]{4,6}$' or crypt(p_pin, v_hash) <> v_hash then
    insert into public.shop_pin_failures (user_id, place_id) values (v_user, v_place.id);
    return jsonb_build_object('ok', false, 'reason', 'wrong_pin', 'left', greatest(0, 4 - v_fails));
  end if;

  if p_amount_cents is null or p_amount_cents not between 1 and 500000 then
    return jsonb_build_object('ok', false, 'reason', 'bad_amount');
  end if;

  begin
    insert into public.shop_uses (user_id, place_id, kind, distance_m, amount_cents, via)
    values (v_user, v_place.id, p_kind, v_distance, p_amount_cents, 'pin')
    returning created_at into v_at;
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'reason', 'already_used');
  end;

  return jsonb_build_object('ok', true, 'at', v_at);
end $$;

revoke all on function public.use_shop(text, public.shop_use_kind, double precision, double precision, text, int, text) from public, anon;
grant execute on function public.use_shop(text, public.shop_use_kind, double precision, double precision, text, int, text) to authenticated;

-- ---------------------------------------------------------------------------
-- QR del cliente y mini web de la tienda
-- ---------------------------------------------------------------------------

-- Clave de cupones de cada usuario: `key` va en el QR; `secret` firma el QR y solo lo ve su dueño.
create table public.shop_wallets (
  user_id uuid primary key references auth.users on delete cascade,
  key uuid not null unique default gen_random_uuid(),
  secret bytea not null default extensions.gen_random_bytes(32),
  created_at timestamptz not null default now()
);
alter table public.shop_wallets enable row level security;
-- Sin políticas: solo se lee con my_coupon_key().

create function public.my_coupon_key()
returns jsonb
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_user uuid := auth.uid();
  v_row public.shop_wallets;
begin
  if v_user is null then
    return null;
  end if;
  insert into public.shop_wallets (user_id) values (v_user) on conflict (user_id) do nothing;
  select * into v_row from public.shop_wallets where user_id = v_user;
  return jsonb_build_object('key', v_row.key, 'secret', encode(v_row.secret, 'hex'));
end $$;
revoke all on function public.my_coupon_key() from public, anon;
grant execute on function public.my_coupon_key() to authenticated;

-- Acceso de la tienda a su mini web. Se guarda solo el SHA-256 del token; el token va en el QR de acceso.
create table public.shop_access (
  id bigint generated always as identity primary key,
  place_id uuid not null references public.places on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
alter table public.shop_access enable row level security;
create policy "moderadores leen" on public.shop_access for select using (public.is_moderator());

-- Crea un acceso nuevo y devuelve el token UNA vez. Revoca los anteriores de esa tienda.
-- Enlace para la tienda: https://<dominio>/tienda#t=<token>
create function public.create_shop_access(p_place text, p_city text default 'ceuta')
returns text
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_place uuid;
  v_token text := encode(gen_random_bytes(24), 'hex');
begin
  if not public.is_moderator() then
    raise exception 'solo moderadores';
  end if;
  select p.id into v_place from public.places p join public.cities c on c.id = p.city_id
  where c.slug = p_city and p.slug = p_place and p.kind = 'shop';
  if v_place is null then
    raise exception 'comercio desconocido';
  end if;
  update public.shop_access set revoked_at = now() where place_id = v_place and revoked_at is null;
  insert into public.shop_access (place_id, token_hash) values (v_place, encode(digest(v_token, 'sha256'), 'hex'));
  return v_token;
end $$;
revoke all on function public.create_shop_access(text, text) from public, anon;
grant execute on function public.create_shop_access(text, text) to authenticated;

create function public.shop_from_token(p_token text)
returns public.places
language sql stable security definer set search_path = public, extensions as $$
  select p.* from public.shop_access a join public.places p on p.id = a.place_id
  where a.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex') and a.revoked_at is null and p.kind = 'shop';
$$;
revoke all on function public.shop_from_token(text) from public, anon, authenticated;

-- Qué tienda es este token (para el título de la mini web).
create function public.shop_desk_place(p_token text)
returns text
language sql stable security definer set search_path = public, extensions as $$
  select slug from public.shop_from_token(p_token);
$$;
revoke all on function public.shop_desk_place(text) from public;
grant execute on function public.shop_desk_place(text) to anon, authenticated;

-- La tienda escanea el QR del cliente. Decide sola si es la ventaja (primera vez) o una compra (una al día).
create function public.shop_scan(p_token text, p_payload text, p_amount_cents int)
returns jsonb
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_place public.places;
  v_parts text[];
  v_slot bigint;
  v_now_slot bigint := floor(extract(epoch from now()) / 10);
  v_wallet public.shop_wallets;
  v_kind public.shop_use_kind;
  v_at timestamptz;
begin
  select * into v_place from public.shop_from_token(p_token);
  if v_place.id is null or v_place.shop is null then
    return jsonb_build_object('ok', false, 'reason', 'bad_token');
  end if;
  if p_amount_cents is null or p_amount_cents not between 1 and 500000 then
    return jsonb_build_object('ok', false, 'reason', 'bad_amount');
  end if;

  v_parts := regexp_match(coalesce(p_payload, ''), '^M1\.([0-9a-f-]{8,64})\.([a-z0-9-]{1,80})\.([0-9]{1,12})\.([0-9a-f]{16})$');
  if v_parts is null then
    return jsonb_build_object('ok', false, 'reason', 'bad_qr');
  end if;
  if v_parts[2] <> v_place.slug then
    return jsonb_build_object('ok', false, 'reason', 'wrong_shop');
  end if;
  v_slot := v_parts[3]::bigint;
  if v_slot > v_now_slot + 1 or v_slot < v_now_slot - 2 then
    return jsonb_build_object('ok', false, 'reason', 'expired');
  end if;
  select * into v_wallet from public.shop_wallets where key::text = v_parts[1];
  if v_wallet.user_id is null
     or substr(encode(hmac(convert_to(v_parts[1] || '|' || v_parts[2] || '|' || v_parts[3], 'UTF8'), v_wallet.secret, 'sha256'), 'hex'), 1, 16) <> v_parts[4] then
    return jsonb_build_object('ok', false, 'reason', 'bad_signature');
  end if;

  if not exists (select 1 from public.check_ins where user_id = v_wallet.user_id and place_id = v_place.id) then
    return jsonb_build_object('ok', false, 'reason', 'not_stamped');
  end if;

  if jsonb_typeof(v_place.shop -> 'perk') = 'object'
     and not exists (select 1 from public.shop_uses where user_id = v_wallet.user_id and place_id = v_place.id and kind = 'perk') then
    v_kind := 'perk';
  elsif coalesce((v_place.shop ->> 'purchases')::boolean, false) then
    v_kind := 'purchase';
  else
    return jsonb_build_object('ok', false, 'reason', 'already_used');
  end if;

  begin
    insert into public.shop_uses (user_id, place_id, kind, amount_cents, via)
    values (v_wallet.user_id, v_place.id, v_kind, p_amount_cents, 'scan')
    returning created_at into v_at;
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'reason', 'already_used');
  end;
  return jsonb_build_object('ok', true, 'kind', v_kind, 'at', v_at);
end $$;
revoke all on function public.shop_scan(text, text, int) from public;
grant execute on function public.shop_scan(text, text, int) to anon, authenticated;

-- Canjes de la tienda (últimos 400 días): hora, tipo e importe. Sin datos de los clientes.
create function public.shop_desk_history(p_token text)
returns table (at timestamptz, kind public.shop_use_kind, "amountCents" int)
language sql stable security definer set search_path = public, extensions as $$
  select su.created_at, su.kind, su.amount_cents
  from public.shop_uses su
  where su.place_id = (select id from public.shop_from_token(p_token))
    and su.created_at > now() - interval '400 days'
  order by su.created_at desc;
$$;
revoke all on function public.shop_desk_history(text) from public;
grant execute on function public.shop_desk_history(text) to anon, authenticated;

-- Recuento por comercio y mes, sin identidades. Personas distintas por debajo de 5 se ocultan (como en los informes).
create function public.shop_use_stats(p_place text, p_city text default 'ceuta')
returns table (month date, perks int, purchases int, people int, amount_cents bigint)
language sql stable security definer set search_path = public as $$
  select date_trunc('month', su.created_at at time zone 'Europe/Madrid')::date as month,
         count(*) filter (where su.kind = 'perk')::int,
         count(*)::int,
         case when count(distinct su.user_id) < 5 then null else count(distinct su.user_id)::int end,
         sum(su.amount_cents)::bigint
  from public.shop_uses su
  join public.places p on p.id = su.place_id
  join public.cities c on c.id = p.city_id
  where public.is_moderator() and c.slug = p_city and p.slug = p_place
  group by 1
  order by 1;
$$;
revoke all on function public.shop_use_stats(text, text) from public, anon;
grant execute on function public.shop_use_stats(text, text) to authenticated;

-- ===========================================================================
-- 9. Rutas temáticas
-- ===========================================================================
-- Rutas temáticas: tema (para la etiqueta de la tarjeta) y una frase de presentación.
-- Cada ruta ya tiene su sello de colección (stamps.kind = 'collection'); la cartilla lo pinta como sello especial.

alter table public.collections
  add column theme text check (theme in ('clasica', 'historia', 'leyendas', 'museos', 'playas', 'deporte')),
  add column intro text check (char_length(intro) <= 300);

-- ===========================================================================
-- 10. Vista de gestión
-- ===========================================================================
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
create type public.staff_role as enum ('editor', 'lector', 'colaborador');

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

-- Las políticas del equipo van «to authenticated»: quien no tiene sesión no puede ejecutar estas funciones, y si la
-- política le tocara, no podría leer ni el mapa público.
create policy "mi acceso" on public.city_staff for select to authenticated using (user_id = auth.uid() or public.is_superadmin());

-- Lo mismo por RLS para quien use las tablas directamente: cada uno solo su ciudad.
create policy "equipo de la ciudad lee todo" on public.places for select to authenticated using (public.can_read_city(city_id));
create policy "editores de la ciudad crean" on public.places for insert to authenticated with check (public.can_edit_city(city_id));
create policy "editores de la ciudad editan" on public.places for update to authenticated
  using (public.can_edit_city(city_id)) with check (public.can_edit_city(city_id));
create policy "editores de la ciudad clasifican" on public.place_categories for all to authenticated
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
create policy "equipo de la ciudad lee el historial" on public.place_edits for select to authenticated using (public.can_read_city(city_id));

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
  where public.has_consent(v.user_id, 'usage_profile') and not public.is_unlikely_day(v.user_id, v.created_at)
  union all
  select ci.user_id, p.city_id, p.id, p.neighborhood_id, ci.created_at,
         pr.visitor_type, pr.home_country, pr.age_band
  from public.check_ins ci
  join public.places p on p.id = ci.place_id
  left join public.profiles pr on pr.id = ci.user_id
  where p.kind not in ('fixed', 'community') and public.has_consent(ci.user_id, 'usage_profile')
    and not public.is_unlikely_day(ci.user_id, ci.created_at);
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

-- ===========================================================================
-- 11. Gestión: propuestas e importación
-- ===========================================================================
-- Subir, importar y exportar datos en la gestión (Nammu, 18-12-2026).
--
-- 1. Rol «colaborador»: alguien de fuera (oficina de turismo, una asociación…) que sube datos de SU ciudad
--    sin tocar el mapa. Lo que sube queda en la bandeja de propuestas hasta que un editor lo acepta.
-- 2. Importar en bloque (editor o Admin Mapin): una lista de sitios o eventos, completos o solo con los
--    campos que cambian. Todo o nada: si una fila falla, no se guarda ninguna.
-- 3. Formulario público («Propón un evento o un sitio»): cualquiera, sin cuenta (sesión anónima), manda una
--    propuesta que llega a la misma bandeja. Solo unos pocos campos, con límite por persona y por día.
-- Exportar no necesita SQL: sale de gestion_places() en el navegador (JSON y CSV).

create function public.can_propose_city(p_city uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.staff_role_in(p_city) in ('admin', 'editor', 'colaborador'), false);
$$;

create table public.place_proposals (
  id bigint generated always as identity primary key,
  city_id uuid not null references public.cities on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9-]{2,80}$'),
  -- Solo los campos que propone, con la forma del tipo Place. Nunca el estado: eso lo decide el editor.
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  is_new boolean not null,
  -- De dónde viene, tal cual se enseña: «agenda-enero.csv».
  source text check (char_length(source) <= 120),
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  reviewed_by uuid references auth.users on delete set null,
  reviewed_at timestamptz,
  review_note text check (char_length(review_note) <= 300),
  -- Por dónde llegó: gestión (a mano o archivo), el formulario público o la entrada automática (API).
  channel text not null default 'gestion' check (channel in ('gestion', 'formulario', 'api')),
  -- Solo del formulario, opcional y solo para preguntarle dudas: quién lo manda y cómo contestarle.
  contact_name text check (char_length(contact_name) <= 80),
  contact text check (char_length(contact) <= 120)
);
create index place_proposals_city_idx on public.place_proposals (city_id, status, created_at desc);
alter table public.place_proposals enable row level security;
create policy "equipo de la ciudad lee las propuestas" on public.place_proposals for select to authenticated using (public.can_read_city(city_id));

-- El sitio actual con los campos nuevos encima (los que no vienen no cambian).
create function public.gestion_merge_place(p_city uuid, p_item jsonb) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select public.gestion_place_json(p) from public.places p where p.city_id = p_city and p.slug = p_item ->> 'slug'),
                  jsonb_build_object('kind', 'fixed', 'status', 'pending'))
         || (p_item - 'updatedAt');
$$;
revoke all on function public.gestion_merge_place(uuid, jsonb) from public, anon, authenticated;

-- Colaborador (o editor) sube propuestas. Devuelve cuántas quedaron en la bandeja.
create function public.gestion_propose(p_city text, p_places jsonb, p_source text default null) returns integer
language plpgsql volatile security definer set search_path = public as $$
declare
  v_city public.cities := public.gestion_city(p_city);
  v_item jsonb;
  v_n integer := 0;
begin
  if not public.can_propose_city(v_city.id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if jsonb_typeof(p_places) <> 'array' or jsonb_array_length(p_places) = 0 then
    raise exception 'empty_file' using errcode = '22023';
  end if;
  if jsonb_array_length(p_places) > 500 then
    raise exception 'too_many_rows' using errcode = '22023';
  end if;
  for v_item in select * from jsonb_array_elements(p_places) loop
    if coalesce(v_item ->> 'slug', '') !~ '^[a-z0-9-]{2,80}$' then
      raise exception 'bad_slug' using errcode = '22023';
    end if;
    insert into public.place_proposals (city_id, slug, data, is_new, source, created_by)
    values (v_city.id, v_item ->> 'slug', v_item - 'status' - 'updatedAt',
            not exists (select 1 from public.places p where p.city_id = v_city.id and p.slug = v_item ->> 'slug'),
            nullif(trim(p_source), ''), auth.uid());
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;

create function public.gestion_proposals(p_city text, p_status text default 'pending') returns jsonb
language sql stable security definer set search_path = public, auth as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', pp.id, 'slug', pp.slug, 'data', pp.data, 'isNew', pp.is_new, 'source', pp.source,
      'by', coalesce(u.email, '—'), 'at', pp.created_at, 'status', pp.status,
      'reviewedAt', pp.reviewed_at, 'reviewNote', pp.review_note,
      'channel', pp.channel, 'contactName', pp.contact_name, 'contact', pp.contact,
      'current', (select public.gestion_place_json(p) from public.places p where p.city_id = pp.city_id and p.slug = pp.slug))
    order by pp.created_at desc), '[]')
  from public.place_proposals pp
  left join auth.users u on u.id = pp.created_by
  where pp.city_id = (public.gestion_city(p_city)).id
    and (p_status = 'all' or pp.status = p_status);
$$;

-- Aceptar aplica la propuesta (un sitio nuevo sale publicado; uno que ya existía conserva su estado).
-- p_apply = false: el editor ya la guardó retocada desde el editor y solo se marca como aceptada.
create function public.gestion_review(p_id bigint, p_accept boolean, p_note text default null, p_apply boolean default true) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  v_p public.place_proposals;
  v_city public.cities;
  v_doc jsonb;
begin
  select * into v_p from public.place_proposals where id = p_id for update;
  if not found or v_p.status <> 'pending' then
    raise exception 'not_pending' using errcode = '22023';
  end if;
  select * into v_city from public.cities where id = v_p.city_id;
  if not public.can_edit_city(v_city.id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_accept and p_apply then
    v_doc := public.gestion_merge_place(v_city.id, v_p.data || jsonb_build_object('slug', v_p.slug));
    if v_p.is_new then
      v_doc := v_doc || '{"status": "published"}';
    end if;
    perform public.gestion_save_place(v_city.slug, v_doc);
  end if;
  update public.place_proposals
    set status = case when p_accept then 'accepted' else 'rejected' end,
        reviewed_by = auth.uid(), reviewed_at = now(), review_note = nullif(trim(p_note), '')
  where id = p_id;
end $$;

-- Importar en bloque (editor o Admin Mapin). Todo o nada. El error dice la fila: «row 3: too_far_from_city».
create function public.gestion_import(p_city text, p_places jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_city public.cities := public.gestion_city(p_city);
  v_item jsonb;
  v_i integer := 0;
  v_created integer := 0;
  v_updated integer := 0;
  v_exists boolean;
begin
  if not public.can_edit_city(v_city.id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if jsonb_typeof(p_places) <> 'array' or jsonb_array_length(p_places) = 0 then
    raise exception 'empty_file' using errcode = '22023';
  end if;
  if jsonb_array_length(p_places) > 500 then
    raise exception 'too_many_rows' using errcode = '22023';
  end if;
  for v_item in select * from jsonb_array_elements(p_places) loop
    v_i := v_i + 1;
    v_exists := exists (select 1 from public.places p where p.city_id = v_city.id and p.slug = v_item ->> 'slug');
    begin
      perform public.gestion_save_place(p_city, public.gestion_merge_place(v_city.id, v_item));
    exception when others then
      raise exception 'row %: %', v_i, sqlerrm using errcode = '22023';
    end;
    if v_exists then v_updated := v_updated + 1; else v_created := v_created + 1; end if;
  end loop;
  return jsonb_build_object('created', v_created, 'updated', v_updated);
end $$;

-- Formulario público. Cualquier sesión (también anónima) puede mandar hasta 5 propuestas al día,
-- y la ciudad recibe como mucho 200 al día. Devuelve el slug con el que queda.
create function public.propose_public(p_city text, p_item jsonb, p_contact_name text default null, p_contact text default null)
returns text
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_city public.cities;
  v_kind text := coalesce(p_item ->> 'kind', 'event');
  v_name text := trim(coalesce(p_item ->> 'name', ''));
  v_slug text;
  v_data jsonb;
  v_lat double precision := (p_item -> 'location' ->> 'lat')::double precision;
  v_lng double precision := (p_item -> 'location' ->> 'lng')::double precision;
begin
  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = '28000';
  end if;
  select * into v_city from public.cities where slug = p_city;
  if not found then
    raise exception 'unknown_city' using errcode = '22023';
  end if;
  if (select count(*) from public.place_proposals where created_by = auth.uid() and channel = 'formulario'
      and created_at > now() - interval '1 day') >= 5
     or (select count(*) from public.place_proposals where city_id = v_city.id and channel = 'formulario'
      and created_at > now() - interval '1 day') >= 200 then
    raise exception 'rate_limited' using errcode = '22023';
  end if;
  if v_kind not in ('event', 'fixed') then
    raise exception 'bad_kind' using errcode = '22023';
  end if;
  if char_length(v_name) < 3 or char_length(v_name) > 120 then
    raise exception 'name_required' using errcode = '22023';
  end if;
  if v_kind = 'event' and not coalesce((p_item ->> 'endsAt')::timestamptz > (p_item ->> 'startsAt')::timestamptz, false) then
    raise exception 'event_dates_required' using errcode = '22023';
  end if;
  if v_lat is not null and v_lng is not null and st_distance(
       st_setsrid(st_makepoint(v_lng, v_lat), 4326)::geography,
       st_setsrid(st_makepoint(v_city.center_lng, v_city.center_lat), 4326)::geography) > 40000 then
    raise exception 'too_far_from_city' using errcode = '22023';
  end if;

  -- Slug a partir del nombre; si ya existe (o ya está propuesto), con un sufijo.
  v_slug := left(trim(both '-' from regexp_replace(lower(unaccent_text(v_name)), '[^a-z0-9]+', '-', 'g')), 70);
  if char_length(v_slug) < 2 then v_slug := 'propuesta'; end if;
  if exists (select 1 from public.places where city_id = v_city.id and slug = v_slug)
     or exists (select 1 from public.place_proposals where city_id = v_city.id and slug = v_slug and status = 'pending') then
    v_slug := v_slug || '-' || substr(md5(random()::text), 1, 4);
  end if;

  -- Solo estos campos: nada de estado, radio, fotos ni comercio.
  v_data := jsonb_strip_nulls(jsonb_build_object(
    'kind', v_kind,
    'name', v_name,
    'categories', case when v_kind = 'event' then '["evento"]'::jsonb end,
    'startsAt', p_item -> 'startsAt',
    'endsAt', p_item -> 'endsAt',
    'venue', left(nullif(trim(p_item ->> 'venue'), ''), 120),
    'hours', left(nullif(trim(p_item ->> 'hours'), ''), 60),
    'summary', left(nullif(trim(p_item ->> 'summary'), ''), 160),
    'description', left(nullif(trim(p_item ->> 'description'), ''), 600),
    'location', case when v_lat is not null and v_lng is not null then jsonb_build_object('lat', v_lat, 'lng', v_lng) end,
    'sources', case when coalesce(p_item ->> 'sourceUrl', '') ~ '^https?://' then
                 jsonb_build_array(jsonb_build_object('label', 'Enlace de quien lo propone', 'url', left(p_item ->> 'sourceUrl', 300))) end));

  insert into public.place_proposals (city_id, slug, data, is_new, source, created_by, channel, contact_name, contact)
  values (v_city.id, v_slug, v_data, true, 'Formulario público', auth.uid(), 'formulario',
          left(nullif(trim(p_contact_name), ''), 80), left(nullif(trim(p_contact), ''), 120));
  return v_slug;
end $$;

-- Quitar tildes sin depender de la extensión unaccent.
create function public.unaccent_text(t text) returns text
language sql immutable as $$
  select translate(t, 'áàäâãéèëêíìïîóòöôõúùüûñçÁÀÄÂÃÉÈËÊÍÌÏÎÓÒÖÔÕÚÙÜÛÑÇ', 'aaaaaeeeeiiiiooooouuuuncAAAAAEEEEIIIIOOOOOUUUUNC');
$$;

revoke all on function public.propose_public(text, jsonb, text, text) from public, anon;
grant execute on function public.propose_public(text, jsonb, text, text) to authenticated;

-- El colaborador no puede guardar directamente: solo proponer.
-- (gestion_save_place ya lo impide: can_edit_city solo deja admin y editor.)

revoke all on function public.can_propose_city(uuid) from public, anon;
grant execute on function public.can_propose_city(uuid) to authenticated;
revoke all on function public.gestion_propose(text, jsonb, text) from public, anon;
revoke all on function public.gestion_proposals(text, text) from public, anon;
revoke all on function public.gestion_review(bigint, boolean, text, boolean) from public, anon;
revoke all on function public.gestion_import(text, jsonb) from public, anon;
grant execute on function public.gestion_propose(text, jsonb, text) to authenticated;
grant execute on function public.gestion_proposals(text, text) to authenticated;
grant execute on function public.gestion_review(bigint, boolean, text, boolean) to authenticated;
grant execute on function public.gestion_import(text, jsonb) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- Entrada automática (API): un formulario externo, un webhook o un script manda eventos o sitios
-- a /api/propuestas con una clave de la ciudad. Lo que llega cae en «Propuestas», nunca directo al mapa.
-- La clave solo sirve para proponer en su ciudad; se guarda su huella (sha256), no la clave.

create table public.intake_keys (
  id bigserial primary key,
  city_id uuid not null references public.cities on delete cascade,
  -- Quién la usa, tal cual se enseña en la bandeja: «Formulario de la oficina de turismo».
  label text not null check (char_length(label) between 2 and 80),
  key_hash text not null unique,
  -- Primeros caracteres, para reconocerla en la lista.
  prefix text not null,
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
alter table public.intake_keys enable row level security;
-- Sin políticas: solo se lee y se escribe con las funciones de abajo.

alter table public.place_proposals add column intake_key_id bigint references public.intake_keys on delete set null;

create function public.gestion_intake_keys(p_city text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_city uuid := (select id from public.cities where slug = p_city);
begin
  if not public.can_edit_city(v_city) then raise exception 'forbidden' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', k.id, 'label', k.label, 'prefix', k.prefix, 'createdAt', k.created_at, 'lastUsedAt', k.last_used_at,
      'today', (select count(*) from public.place_proposals pp where pp.intake_key_id = k.id and pp.created_at > now() - interval '1 day'))
    order by k.created_at desc)
    from public.intake_keys k where k.city_id = v_city and k.revoked_at is null), '[]'::jsonb);
end $$;

-- Devuelve la clave entera una sola vez.
create function public.gestion_intake_key_create(p_city text, p_label text) returns text
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_city uuid := (select id from public.cities where slug = p_city);
  v_key text := 'mapin_' || encode(gen_random_bytes(24), 'hex');
begin
  if not public.can_edit_city(v_city) then raise exception 'forbidden' using errcode = '42501'; end if;
  if char_length(trim(coalesce(p_label, ''))) < 2 then raise exception 'label_required' using errcode = '22023'; end if;
  insert into public.intake_keys (city_id, label, key_hash, prefix, created_by)
  values (v_city, left(trim(p_label), 80), encode(digest(v_key, 'sha256'), 'hex'), left(v_key, 12), auth.uid());
  return v_key;
end $$;

create function public.gestion_intake_key_revoke(p_id bigint) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.can_edit_city((select city_id from public.intake_keys where id = p_id)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.intake_keys set revoked_at = now() where id = p_id and revoked_at is null;
end $$;

-- La llama la ruta /api/propuestas (sin sesión). p_items ya viene normalizado por la ruta, pero aquí
-- se vuelve a comprobar todo: solo campos permitidos, tolerante con lo que falta (lo completa el editor).
-- Como mucho 50 por llamada y 300 al día por clave. Devuelve {accepted, slugs, errors: [{row, error}]}.
create function public.intake_propose(p_key text, p_items jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_key public.intake_keys;
  v_city public.cities;
  v_item jsonb;
  v_row int := 0;
  v_name text;
  v_kind text;
  v_slug text;
  v_lat double precision;
  v_lng double precision;
  v_starts timestamptz;
  v_ends timestamptz;
  v_slugs jsonb := '[]'::jsonb;
  v_errors jsonb := '[]'::jsonb;
begin
  select * into v_key from public.intake_keys
   where key_hash = encode(digest(coalesce(p_key, ''), 'sha256'), 'hex') and revoked_at is null;
  if not found then raise exception 'bad_key' using errcode = '28000'; end if;
  select * into v_city from public.cities where id = v_key.city_id;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'empty' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) > 50 then raise exception 'too_many_rows' using errcode = '22023'; end if;
  if (select count(*) from public.place_proposals where intake_key_id = v_key.id
      and created_at > now() - interval '1 day') + jsonb_array_length(p_items) > 300 then
    raise exception 'rate_limited' using errcode = '22023';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_row := v_row + 1;
    v_name := trim(coalesce(v_item ->> 'name', ''));
    if char_length(v_name) < 3 then
      v_errors := v_errors || jsonb_build_object('row', v_row, 'error', 'name_required');
      continue;
    end if;
    v_name := left(v_name, 120);
    v_kind := case when v_item ->> 'kind' = 'fixed' then 'fixed' else 'event' end;
    -- Fechas: si no se entienden o el final no va después del inicio, se quedan vacías.
    begin v_starts := (v_item ->> 'startsAt')::timestamptz; exception when others then v_starts := null; end;
    begin v_ends := (v_item ->> 'endsAt')::timestamptz; exception when others then v_ends := null; end;
    if v_starts is null or v_ends is null or v_ends <= v_starts then v_ends := null; end if;
    if v_kind = 'fixed' then v_starts := null; v_ends := null; end if;
    -- Punto: fuera de la ciudad (más de 40 km) se descarta y lo marca el editor.
    begin
      v_lat := (v_item -> 'location' ->> 'lat')::double precision;
      v_lng := (v_item -> 'location' ->> 'lng')::double precision;
    exception when others then v_lat := null; v_lng := null; end;
    if v_lat is null or v_lng is null or abs(v_lat) > 90 or abs(v_lng) > 180 or st_distance(
         st_setsrid(st_makepoint(v_lng, v_lat), 4326)::geography,
         st_setsrid(st_makepoint(v_city.center_lng, v_city.center_lat), 4326)::geography) > 40000 then
      v_lat := null; v_lng := null;
    end if;

    v_slug := left(trim(both '-' from regexp_replace(lower(unaccent_text(v_name)), '[^a-z0-9]+', '-', 'g')), 70);
    if char_length(v_slug) < 2 then v_slug := 'propuesta'; end if;
    -- La misma propuesta dos veces (el formulario reenvía): se ignora la repetida.
    -- Con fecha, también si ya se revisó o si el evento ya está en el mapa: así un repaso periódico puede mandarlo todo.
    if exists (select 1 from public.place_proposals where intake_key_id = v_key.id and (status = 'pending' or v_starts is not null)
               and data ->> 'name' = v_name and coalesce(data ->> 'startsAt', '') = coalesce(to_jsonb(v_starts) ->> 0, ''))
       or exists (select 1 from public.places where city_id = v_city.id and name = v_name and starts_at = v_starts) then
      v_errors := v_errors || jsonb_build_object('row', v_row, 'error', 'duplicate');
      continue;
    end if;
    if exists (select 1 from public.places where city_id = v_city.id and slug = v_slug)
       or exists (select 1 from public.place_proposals where city_id = v_city.id and slug = v_slug and status = 'pending') then
      v_slug := v_slug || '-' || substr(md5(random()::text), 1, 4);
    end if;

    insert into public.place_proposals (city_id, slug, data, is_new, source, channel, intake_key_id, contact_name, contact)
    values (v_city.id, v_slug, jsonb_strip_nulls(jsonb_build_object(
        'kind', v_kind,
        'name', v_name,
        'categories', case when v_kind = 'event' then '["evento"]'::jsonb end,
        'startsAt', to_jsonb(v_starts),
        'endsAt', to_jsonb(v_ends),
        'venue', left(nullif(trim(v_item ->> 'venue'), ''), 120),
        'hours', left(nullif(trim(v_item ->> 'hours'), ''), 60),
        'summary', left(nullif(trim(v_item ->> 'summary'), ''), 160),
        'description', left(nullif(trim(v_item ->> 'description'), ''), 600),
        'location', case when v_lat is not null then jsonb_build_object('lat', v_lat, 'lng', v_lng) end,
        'sources', case when coalesce(v_item ->> 'sourceUrl', '') ~ '^https?://' then
                     jsonb_build_array(jsonb_build_object('label', v_key.label, 'url', left(v_item ->> 'sourceUrl', 300))) end)),
      true, v_key.label, 'api', v_key.id,
      left(nullif(trim(v_item ->> 'contactName'), ''), 80), left(nullif(trim(v_item ->> 'contact'), ''), 120));
    v_slugs := v_slugs || to_jsonb(v_slug);
  end loop;

  update public.intake_keys set last_used_at = now() where id = v_key.id;
  return jsonb_build_object('accepted', jsonb_array_length(v_slugs), 'slugs', v_slugs, 'errors', v_errors);
end $$;

revoke all on function public.gestion_intake_keys(text) from public, anon;
revoke all on function public.gestion_intake_key_create(text, text) from public, anon;
revoke all on function public.gestion_intake_key_revoke(bigint) from public, anon;
grant execute on function public.gestion_intake_keys(text) to authenticated;
grant execute on function public.gestion_intake_key_create(text, text) to authenticated;
grant execute on function public.gestion_intake_key_revoke(bigint) to authenticated;
-- Sin sesión: la clave es la que autoriza.
revoke all on function public.intake_propose(text, jsonb) from public;
grant execute on function public.intake_propose(text, jsonb) to anon, authenticated;
