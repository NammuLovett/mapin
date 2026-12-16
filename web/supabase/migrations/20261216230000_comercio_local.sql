-- Comercio local (16-12-2026). SIN APLICAR en el Supabase real: aplicar solo con el visto bueno de Nammu.
--
-- Principio: nadie paga por salir en el mapa. Los comercios salen por méritos, en una capa aparte,
-- y no cuentan para barrios ni niveles. Lo que ponen ellos es una ventaja para quien los visita.
--
--  - places.kind = 'shop' y places.shop (jsonb): { perk: { text, conditions } | null, purchases, confirmed }.
--  - El sello del comercio es el de siempre: check_in() por GPS (no cambia).
--  - shop_uses: ventaja canjeada ('perk', una vez por persona y comercio) o compra confirmada
--    ('purchase', una al día). La pulsa el personal en el móvil del cliente vía use_shop(),
--    que exige el sello de la tienda y estar dentro del radio en ese momento.
--  - campaigns: campañas tipo «compra en 5 comercios distintos y entras en el sorteo».
--  - shop_use_stats(): recuento agregado por comercio y mes, sin identidades (para la tienda y la Cámara).

alter type public.place_kind add value if not exists 'shop';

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
  created_at timestamptz not null default now(),
  unique (user_id, place_id, day)
);
create unique index shop_uses_one_perk on public.shop_uses (user_id, place_id) where kind = 'perk';
create index shop_uses_place_idx on public.shop_uses (place_id, created_at);

alter table public.shop_uses enable row level security;
create policy "cada uno ve lo suyo" on public.shop_uses for select using (user_id = auth.uid());
create policy "moderadores leen" on public.shop_uses for select using (public.is_moderator());
-- Sin insert directo: solo use_shop().

create view public.my_shop_uses with (security_invoker = true) as
  select p.slug as place, su.kind, su.created_at as at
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

create or replace function public.use_shop(
  p_place text,
  p_kind public.shop_use_kind,
  p_lat double precision default null,
  p_lng double precision default null,
  p_city text default 'ceuta'
) returns jsonb
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_user uuid := auth.uid();
  v_place public.places;
  v_distance real;
  v_at timestamptz;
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

  begin
    insert into public.shop_uses (user_id, place_id, kind, distance_m)
    values (v_user, v_place.id, p_kind, v_distance)
    returning created_at into v_at;
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'reason', 'already_used');
  end;

  return jsonb_build_object('ok', true, 'at', v_at);
end $$;

revoke all on function public.use_shop(text, public.shop_use_kind, double precision, double precision, text) from public, anon;
grant execute on function public.use_shop(text, public.shop_use_kind, double precision, double precision, text) to authenticated;

-- Recuento por comercio y mes, sin identidades. Personas distintas por debajo de 5 se ocultan (como en los informes).
create or replace function public.shop_use_stats(p_place text, p_city text default 'ceuta')
returns table (month date, perks int, purchases int, people int)
language sql stable security definer set search_path = public as $$
  select date_trunc('month', su.created_at at time zone 'Europe/Madrid')::date as month,
         count(*) filter (where su.kind = 'perk')::int,
         count(*)::int,
         case when count(distinct su.user_id) < 5 then null else count(distinct su.user_id)::int end
  from public.shop_uses su
  join public.places p on p.id = su.place_id
  join public.cities c on c.id = p.city_id
  where public.is_moderator() and c.slug = p_city and p.slug = p_place
  group by 1
  order by 1;
$$;
revoke all on function public.shop_use_stats(text, text) from public, anon;
grant execute on function public.shop_use_stats(text, text) to authenticated;
