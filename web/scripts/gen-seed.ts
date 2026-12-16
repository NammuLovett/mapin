/**
 * Genera supabase/seed.sql a partir de src/data/ceuta.ts, para que la demo
 * y la base de datos usen exactamente los mismos datos de ejemplo.
 *   npm run seed:gen
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { ceuta } from "../src/data/ceuta";

const q = (v: string | null | undefined) => (v === null || v === undefined ? "null" : `'${v.replaceAll("'", "''")}'`);
const { city } = ceuta;
const cityId = `(select id from public.cities where slug = ${q(city.slug)})`;
const out: string[] = [
  "-- Generado por scripts/gen-seed.ts a partir de src/data/ceuta.ts. No editar a mano.",
  "-- Coordenadas de Wikimedia Commons/Wikidata: revisar sobre el terreno antes del piloto.",
  "begin;",
  "set local search_path = public, extensions;",
  `insert into public.cities (slug, name, center_lng, center_lat, zoom, aemet_municipio) values (${q(city.slug)}, ${q(city.name)}, ${city.center[0]}, ${city.center[1]}, ${city.zoom}, ${q(city.aemetMunicipio)});`,
];

for (const n of ceuta.neighborhoods) {
  out.push(`insert into public.neighborhoods (city_id, slug, name, color) values (${cityId}, ${q(n.slug)}, ${q(n.name)}, ${q(n.color)});`);
}
for (const c of ceuta.categories) {
  out.push(`insert into public.categories (slug, name) values (${q(c.slug)}, ${q(c.name)}) on conflict (slug) do nothing;`);
}
for (const p of ceuta.places) {
  const hood = p.neighborhood
    ? `(select id from public.neighborhoods where city_id = ${cityId} and slug = ${q(p.neighborhood)})`
    : "null";
  const loc = p.location ? `st_setsrid(st_makepoint(${p.location.lng}, ${p.location.lat}), 4326)::geography` : "null";
  out.push(
    `insert into public.places (city_id, neighborhood_id, slug, kind, status, name, summary, description, tip_text, tip_author, location, indoor, best_with_wind, check_in_radius, starts_at, ends_at, venue, hours, series, photo, how_to, more, sources, shop) values (` +
      [
        cityId, hood, q(p.slug), q(p.kind), q(p.status), q(p.name), q(p.summary), q(p.description),
        q(p.tip?.text), q(p.tip?.author), loc, p.indoor, q(p.bestWithWind), p.checkInRadius, q(p.startsAt), q(p.endsAt), q(p.venue), q(p.hours), q(p.series),
        p.photo ? `${q(JSON.stringify(p.photo))}::jsonb` : "null", q(p.howTo), q(p.more), `${q(JSON.stringify(p.sources))}::jsonb`,
        p.shop ? `${q(JSON.stringify(p.shop))}::jsonb` : "null",
      ].join(", ") +
      ");",
  );
  for (const c of p.categories) {
    out.push(
      `insert into public.place_categories (place_id, category_id) select p.id, k.id from public.places p, public.categories k where p.city_id = ${cityId} and p.slug = ${q(p.slug)} and k.slug = ${q(c)};`,
    );
  }
}
for (const c of ceuta.campaigns ?? []) {
  out.push(
    `insert into public.campaigns (city_id, slug, name, organizer, starts_at, ends_at, distinct_shops, rubros, prize) values (${cityId}, ${q(c.slug)}, ${q(c.name)}, ${q(c.organizer)}, ${q(c.startsAt)}, ${q(c.endsAt)}, ${c.distinctShops}, ${q(`{${c.rubros.join(",")}}`)}, ${q(c.prize)});`,
  );
}
out.push(`insert into public.place_qr_tokens (place_id) select id from public.places where city_id = ${cityId};`);

for (const c of ceuta.collections) {
  out.push(`insert into public.collections (city_id, slug, name, kind, color, theme, intro) values (${cityId}, ${q(c.slug)}, ${q(c.name)}, ${q(c.kind)}, ${q(c.color)}, ${q(c.theme ?? null)}, ${q(c.intro ?? null)});`);
  c.places.forEach((slug, i) =>
    out.push(
      `insert into public.collection_places (collection_id, place_id, position) select co.id, p.id, ${i} from public.collections co, public.places p where co.city_id = ${cityId} and co.slug = ${q(c.slug)} and p.city_id = ${cityId} and p.slug = ${q(slug)};`,
    ),
  );
  out.push(
    `insert into public.stamps (city_id, slug, name, kind, collection_id) select ${cityId}, ${q("coleccion-" + c.slug)}, ${q(c.name)}, 'collection', id from public.collections where city_id = ${cityId} and slug = ${q(c.slug)};`,
  );
}
for (const l of ceuta.levels) {
  out.push(
    `insert into public.levels (city_id, rank, name, rule, unlocks, requirement) values (${cityId}, ${l.rank}, ${q(l.name)}, ${q(l.rule)}, ${q(l.unlocks)}, ${q(JSON.stringify(l.requirement))});`,
  );
}
out.push("commit;", "");

const file = resolve(__dirname, "../supabase/seed.sql");
writeFileSync(file, out.join("\n"));
console.log(`seed.sql: ${ceuta.places.length} lugares, ${ceuta.collections.length} colecciones`);
