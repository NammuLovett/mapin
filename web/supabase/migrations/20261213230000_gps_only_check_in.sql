-- Sellado solo por GPS (decisión de Nammu, 13-12-2026): se quita el sellado con QR porque una foto
-- del cartel compartida permitía sellar sin estar allí. El método 'qr' se queda en el enum para no
-- romper check-ins antiguos, pero check_in() lo rechaza. Misma regla en src/lib/checkin-rules.ts.
-- La tabla place_qr_tokens deja de usarse.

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
    -- Sin QR: una foto del cartel permitía sellar desde casa. Solo GPS (y honor en costumbres).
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
