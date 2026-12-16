-- Niveles por barrios completos y retos (aprobado por Nammu el 13-12-2026):
-- Turista: primer sello · Explorador: 1 barrio completo · Vecino: 3 barrios completos + 1 reto
-- · Caballa de honor: casi toda Ceuta. Se quitan los 30 días de uso que exigía Vecino.
-- Retos = colecciones que no son barrios (temáticas, exprés, de temporada).
-- Misma regla que src/lib/progress.ts (meetsRequirement). Mantener las dos en sincronía.

create or replace function public.level_for(p_user uuid, p_city uuid) returns integer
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

update public.levels l
set rule = '1 barrio completo', requirement = '{"completedNeighborhoods":1}'
from public.cities c
where l.city_id = c.id and c.slug = 'ceuta' and l.rank = 2;

update public.levels l
set rule = '3 barrios completos y 1 reto', requirement = '{"completedNeighborhoods":3,"completedChallenges":1}'
from public.cities c
where l.city_id = c.id and c.slug = 'ceuta' and l.rank = 3;
