import { CITY_TZ } from "./agenda";
import type { Catalog, CheckIn, Place, Visit } from "./types";

/**
 * Sellos con fecha y contador de visitas (idea de Nammu, 16-12-2026).
 *  - El primer sello de un sitio es el que cuenta para barrios, retos y niveles (progress.ts no cambia).
 *  - Volver a un sitio fijo o de la comunidad apunta una visita: como mucho una por sitio y día
 *    (día en Ceuta) y solo por GPS. Misma regla que check_in() en Supabase.
 *  - Los eventos que se repiten tienen un sello por edición (romeria-san-antonio-2027) y comparten serie.
 */

/** Visitas a partir de las cuales un sitio es «tu sitio de siempre». */
export const FAVOURITE_MIN = 3;

/** Día en Ceuta (AAAA-MM-DD), esté donde esté el móvil. */
export function cityDay(iso: string | Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: CITY_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    typeof iso === "string" ? new Date(iso) : iso,
  );
}

/** Año en Ceuta. */
export function cityYear(iso: string): number {
  return Number(cityDay(iso).slice(0, 4));
}

/** Sitios con contador de visitas: los que tienen lugar fijo y se sellan por GPS. */
export function canRevisit(place: Pick<Place, "kind" | "location">): boolean {
  return (place.kind === "fixed" || place.kind === "community") && place.location !== null;
}

/** Visitas a un sitio, de la más reciente a la más antigua. */
export function visitsTo(visits: Visit[], slug: string): Visit[] {
  return visits.filter((v) => v.place === slug).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

/** ¿Ya hay una visita apuntada hoy (en Ceuta)? */
export function visitedToday(visits: Visit[], slug: string, now: Date): boolean {
  const today = cityDay(now);
  return visits.some((v) => v.place === slug && cityDay(v.at) === today);
}

export interface PlaceVisits {
  place: Place;
  count: number;
  last: string;
}

/**
 * Tus sitios de siempre: los que has visitado más de una vez, de más a menos visitas
 * (a igualdad, el más reciente primero).
 */
export function regulars(catalog: Catalog, visits: Visit[]): PlaceVisits[] {
  const by = new Map<string, Visit[]>();
  for (const v of visits) by.set(v.place, [...(by.get(v.place) ?? []), v]);
  const out: PlaceVisits[] = [];
  for (const [slug, list] of by) {
    const place = catalog.places.find((p) => p.slug === slug);
    if (!place || list.length < 2) continue;
    const last = list.reduce((m, v) => (Date.parse(v.at) > Date.parse(m) ? v.at : m), list[0].at);
    out.push({ place, count: list.length, last });
  }
  return out.sort((a, b) => b.count - a.count || Date.parse(b.last) - Date.parse(a.last));
}

/** Tu sitio favorito: el más visitado, si llega a FAVOURITE_MIN visitas. */
export function favourite(catalog: Catalog, visits: Visit[]): PlaceVisits | null {
  const top = regulars(catalog, visits)[0];
  return top && top.count >= FAVOURITE_MIN ? top : null;
}

export interface Edition {
  year: number;
  place: Place;
  stamped: boolean;
}

export interface SeriesProgress {
  series: string;
  /** Nombre del evento (el de la última edición). */
  name: string;
  editions: Edition[];
  /** Años seguidos con sello, contando hacia atrás desde el último año sellado. */
  streak: number;
  stampedYears: number[];
}

/** Año de una edición: el de su fecha de inicio en Ceuta. */
export function editionYear(place: Place): number | null {
  return place.startsAt ? cityYear(place.startsAt) : null;
}

/** Eventos que se repiten: sus ediciones por año, cuáles tienes y tu racha. */
export function seriesProgress(catalog: Catalog, checkIns: CheckIn[]): SeriesProgress[] {
  const stamped = new Set(checkIns.map((c) => c.place));
  const groups = new Map<string, Place[]>();
  for (const p of catalog.places) {
    if (p.kind !== "event" || !p.series || p.status !== "published") continue;
    groups.set(p.series, [...(groups.get(p.series) ?? []), p]);
  }
  return [...groups.entries()].map(([series, places]) => {
    const editions = places
      .map((place) => ({ year: editionYear(place) ?? 0, place, stamped: stamped.has(place.slug) }))
      .sort((a, b) => a.year - b.year);
    const stampedYears = [...new Set(editions.filter((e) => e.stamped).map((e) => e.year))].sort((a, b) => a - b);
    return {
      series,
      name: editions[editions.length - 1].place.name,
      editions,
      streak: streakOf(stampedYears),
      stampedYears,
    };
  });
}

/** Años seguidos al final de la lista: [2024, 2026, 2027, 2028] → 3. */
export function streakOf(years: number[]): number {
  if (!years.length) return 0;
  const sorted = [...new Set(years)].sort((a, b) => a - b);
  let n = 1;
  for (let i = sorted.length - 1; i > 0 && sorted[i] - sorted[i - 1] === 1; i--) n++;
  return n;
}

export type TimelineEntry =
  | { type: "first"; at: string; place: Place }
  | { type: "visit"; at: string; place: Place; n: number }
  | { type: "edition"; at: string; place: Place; year: number };

/**
 * Tu cronología: todo lo que has sellado y cada vuelta a tus sitios, de lo más reciente a lo más antiguo.
 * Es la base del futuro «Mi año en Ceuta».
 */
export function timeline(catalog: Catalog, checkIns: CheckIn[], visits: Visit[]): TimelineEntry[] {
  const find = (slug: string) => catalog.places.find((p) => p.slug === slug);
  const out: TimelineEntry[] = [];
  for (const c of checkIns) {
    const place = find(c.place);
    if (!place) continue;
    const year = place.series ? editionYear(place) : null;
    out.push(year ? { type: "edition", at: c.at, place, year } : { type: "first", at: c.at, place });
  }
  const by = new Map<string, Visit[]>();
  for (const v of visits) by.set(v.place, [...(by.get(v.place) ?? []), v]);
  for (const [slug, list] of by) {
    const place = find(slug);
    if (!place) continue;
    // La primera visita es el sello: ya está en la lista.
    list
      .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
      .forEach((v, i) => i > 0 && out.push({ type: "visit", at: v.at, place, n: i + 1 }));
  }
  return out.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

export interface YearSummary {
  year: number;
  stamps: number;
  visits: number;
  favourite: PlaceVisits | null;
}

/** Resumen de un año (base de «Mi año en Ceuta»): sellos nuevos, vueltas y sitio favorito de ese año. */
export function yearSummary(catalog: Catalog, checkIns: CheckIn[], visits: Visit[], year: number): YearSummary {
  const inYear = (at: string) => cityYear(at) === year;
  const yearVisits = visits.filter((v) => inYear(v.at));
  const firsts = new Set(checkIns.filter((c) => inYear(c.at)).map((c) => `${c.place}|${cityDay(c.at)}`));
  return {
    year,
    stamps: checkIns.filter((c) => inYear(c.at)).length,
    // Vueltas: las visitas que no son el día del primer sello.
    visits: yearVisits.filter((v) => !firsts.has(`${v.place}|${cityDay(v.at)}`)).length,
    favourite: favourite(catalog, yearVisits),
  };
}
