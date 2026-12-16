-- Comercio local (16-12-2026). SIN APLICAR en el Supabase real: aplicar solo con el visto bueno de Nammu.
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

create or replace function public.set_shop_pin(p_place text, p_pin text, p_city text default 'ceuta')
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

create or replace function public.use_shop(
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

create or replace function public.my_coupon_key()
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
create or replace function public.create_shop_access(p_place text, p_city text default 'ceuta')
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

create or replace function public.shop_from_token(p_token text)
returns public.places
language sql stable security definer set search_path = public, extensions as $$
  select p.* from public.shop_access a join public.places p on p.id = a.place_id
  where a.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex') and a.revoked_at is null and p.kind = 'shop';
$$;
revoke all on function public.shop_from_token(text) from public, anon, authenticated;

-- Qué tienda es este token (para el título de la mini web).
create or replace function public.shop_desk_place(p_token text)
returns text
language sql stable security definer set search_path = public, extensions as $$
  select slug from public.shop_from_token(p_token);
$$;
revoke all on function public.shop_desk_place(text) from public;
grant execute on function public.shop_desk_place(text) to anon, authenticated;

-- La tienda escanea el QR del cliente. Decide sola si es la ventaja (primera vez) o una compra (una al día).
create or replace function public.shop_scan(p_token text, p_payload text, p_amount_cents int)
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
create or replace function public.shop_desk_history(p_token text)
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
create or replace function public.shop_use_stats(p_place text, p_city text default 'ceuta')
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
