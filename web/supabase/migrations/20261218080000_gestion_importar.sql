-- Subir, importar y exportar datos en la gestión (Nammu, 18-12-2026).
--
-- 1. Rol «colaborador»: alguien de fuera (oficina de turismo, una asociación…) que sube datos de SU ciudad
--    sin tocar el mapa. Lo que sube queda en la bandeja de propuestas hasta que un editor lo acepta.
-- 2. Importar en bloque (editor o Admin Mapin): una lista de sitios o eventos, completos o solo con los
--    campos que cambian. Todo o nada: si una fila falla, no se guarda ninguna.
-- 3. Formulario público («Propón un evento o un sitio»): cualquiera, sin cuenta (sesión anónima), manda una
--    propuesta que llega a la misma bandeja. Solo unos pocos campos, con límite por persona y por día.
-- Exportar no necesita SQL: sale de gestion_places() en el navegador (JSON y CSV).

alter type public.staff_role add value if not exists 'colaborador';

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
  -- Por dónde llegó: gestión (a mano o archivo) o el formulario público.
  channel text not null default 'gestion' check (channel in ('gestion', 'formulario')),
  -- Solo del formulario, opcional y solo para preguntarle dudas: quién lo manda y cómo contestarle.
  contact_name text check (char_length(contact_name) <= 80),
  contact text check (char_length(contact) <= 120)
);
create index place_proposals_city_idx on public.place_proposals (city_id, status, created_at desc);
alter table public.place_proposals enable row level security;
create policy "equipo de la ciudad lee las propuestas" on public.place_proposals for select using (public.can_read_city(city_id));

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
