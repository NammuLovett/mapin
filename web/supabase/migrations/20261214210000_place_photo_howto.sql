-- Fotos con licencia libre, indicaciones («cómo llegar») y fuentes de cada sitio.
-- La foto guarda autor, licencia y enlace al original para enseñar siempre el crédito.

alter table public.places
  add column photo jsonb check (
    photo is null or (photo ? 'src' and photo ? 'author' and photo ? 'license' and photo ? 'licenseUrl' and photo ? 'sourceUrl')
  ),
  add column how_to text check (char_length(how_to) <= 300),
  add column sources jsonb not null default '[]' check (jsonb_typeof(sources) = 'array');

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
        'startsAt', p.starts_at, 'endsAt', p.ends_at,
        'photo', p.photo, 'howTo', p.how_to, 'sources', p.sources) order by p.name)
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
