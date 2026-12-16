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

-- Los sellos que ya existían cuentan como la primera visita.
insert into public.place_visits (user_id, place_id, visited_on, method, distance_m, created_at)
select ci.user_id, ci.place_id, (ci.created_at at time zone 'Europe/Madrid')::date, ci.method, ci.distance_m, ci.created_at
from public.check_ins ci
join public.places p on p.id = ci.place_id
where p.kind in ('fixed', 'community')
on conflict do nothing;

-- Historial del usuario actual, en la forma del tipo Visit.
create view public.my_visits with (security_invoker = true) as
  select p.slug as place, v.created_at as at
  from public.place_visits v join public.places p on p.id = v.place_id
  where v.user_id = auth.uid();

-- check_in(): igual que antes para el primer sello. Si el sitio ya estaba sellado, apunta la visita de hoy.
-- Devuelve además visit_added (se apuntó una visita nueva), visited_today (hoy ya estaba) y visits (total).
create or replace function public.check_in(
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
  if found then
    if not v_revisitable then
      return jsonb_build_object('ok', true, 'already_had', true, 'at', v_existing.created_at);
    end if;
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

create or replace function public.city_catalog(p_city text) returns jsonb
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
        'photo', p.photo, 'howTo', p.how_to, 'more', p.more, 'sources', p.sources) order by p.name)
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

-- La copia de mis datos incluye las visitas.
create or replace function public.export_my_data() returns jsonb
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
create or replace function public.purge_inactive_anonymous(p_months integer default 12) returns integer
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
