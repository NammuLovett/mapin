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
create view public.analytics_check_ins as
  select p.city_id, p.neighborhood_id, ci.place_id, ci.method, date_trunc('hour', ci.created_at) as hour
  from public.check_ins ci
  join public.places p on p.id = ci.place_id
  where public.has_consent(ci.user_id, 'usage_profile');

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
