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
create type public.place_kind as enum ('fixed', 'community', 'event', 'custom');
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

-- ---------------------------------------------------------------------------
-- Lógica: niveles, check-in, recomendaciones
-- ---------------------------------------------------------------------------

-- Nivel de un usuario en una ciudad. Misma regla que src/lib/progress.ts (computeProgress).
create function public.level_for(p_user uuid, p_city uuid) returns integer
language plpgsql stable security definer set search_path = public as $$
declare
  v_completed int;
  v_hoods int;
  v_days int;
  v_completion real;
  v_rank int := 1;
  l record;
begin
  select count(*) into v_completed
  from public.collections c
  where c.city_id = p_city
    and exists (select 1 from public.collection_places cp where cp.collection_id = c.id)
    and not exists (
      select 1 from public.collection_places cp
      where cp.collection_id = c.id
        and not exists (select 1 from public.check_ins ci where ci.user_id = p_user and ci.place_id = cp.place_id)
    );

  select count(distinct p.neighborhood_id) into v_hoods
  from public.check_ins ci join public.places p on p.id = ci.place_id
  where ci.user_id = p_user and p.city_id = p_city and p.neighborhood_id is not null;

  select coalesce(floor(extract(epoch from now() - min(ci.created_at)) / 86400), 0) into v_days
  from public.check_ins ci join public.places p on p.id = ci.place_id
  where ci.user_id = p_user and p.city_id = p_city;

  select coalesce(
           count(ci.id)::real / nullif(count(*), 0), 0)
    into v_completion
  from public.places p
  left join public.check_ins ci on ci.place_id = p.id and ci.user_id = p_user
  where p.city_id = p_city and p.kind = 'fixed' and p.status = 'published';

  for l in select * from public.levels where city_id = p_city order by rank loop
    exit when coalesce((l.requirement->>'completedCollections')::int, 0) > v_completed
           or coalesce((l.requirement->>'distinctNeighborhoods')::int, 0) > v_hoods
           or coalesce((l.requirement->>'daysActive')::int, 0) > v_days
           or coalesce((l.requirement->>'cityCompletion')::real, 0) > v_completion;
    v_rank := l.rank;
  end loop;
  return v_rank;
end $$;

-- Check-in validado en el servidor. Mismas reglas que src/lib/checkin-rules.ts.
-- Devuelve {ok, reason?, distance?, already_had?, at?, level?, new_stamps?}.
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
begin
  if v_user is null then
    return jsonb_build_object('ok', false, 'reason', 'not_signed_in');
  end if;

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
    if p_token is null or not exists (
      select 1 from public.place_qr_tokens t where t.place_id = v_place.id and t.token = p_token
    ) then
      return jsonb_build_object('ok', false, 'reason', 'bad_token');
    end if;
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

  select * into v_existing from public.check_ins where user_id = v_user and place_id = v_place.id;
  if found then
    return jsonb_build_object('ok', true, 'already_had', true, 'at', v_existing.created_at);
  end if;

  insert into public.check_ins (user_id, place_id, method, distance_m)
  values (v_user, v_place.id, p_method, v_distance)
  returning created_at into v_at;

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
    'distance', round(v_distance), 'level', v_rank, 'new_stamps', to_jsonb(v_new_stamps)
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

-- ---------------------------------------------------------------------------
-- Lectura
-- ---------------------------------------------------------------------------

-- Catálogo público de una ciudad con la forma del tipo Catalog de src/lib/types.ts.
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
        'startsAt', p.starts_at, 'endsAt', p.ends_at) order by p.name)
        from public.places p join c on c.id = p.city_id
        left join public.neighborhoods n on n.id = p.neighborhood_id
        where p.status = 'published'), '[]'),
    'collections', coalesce((select jsonb_agg(jsonb_build_object(
        'slug', co.slug, 'name', co.name, 'kind', co.kind, 'color', co.color,
        'places', coalesce((select jsonb_agg(p.slug order by cp.position) from public.collection_places cp
                            join public.places p on p.id = cp.place_id
                            where cp.collection_id = co.id and p.status = 'published'), '[]')) order by co.kind, co.name)
        from public.collections co join c on c.id = co.city_id), '[]'),
    'levels', coalesce((select jsonb_agg(jsonb_build_object(
        'rank', l.rank, 'name', l.name, 'rule', l.rule, 'unlocks', l.unlocks, 'requirement', l.requirement) order by l.rank)
        from public.levels l join c on c.id = l.city_id), '[]')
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
create policy "recomendaciones legibles" on public.recommendations for select using (true);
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
grant execute on function public.check_in to authenticated;
grant execute on function public.city_catalog to anon, authenticated;
revoke all on function public.level_for from public, anon, authenticated;
