import type { Place } from "@/lib/types";
import { addDays, type ActivityRow, type RouteRunRow, type ViewRow } from "./stats";
import type { Person, StaffMember } from "./types";

/**
 * Datos SIMULADOS para enseñar la gestión sin Supabase. Nada de esto es uso real de Mapin:
 * la pantalla lo dice en cada gráfica. Semilla fija: cada día sale igual en cada carga.
 */

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(r: () => number, items: readonly (readonly [T, number])[]): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let x = r() * total;
  for (const [v, w] of items) {
    x -= w;
    if (x <= 0) return v;
  }
  return items[items.length - 1][0];
}

const VISITOR = [["visitor", 50], ["resident", 32], ["temporary", 13], [null, 5]] as const;
const COUNTRY = [["ES", 68], ["MA", 12], ["GB", 5], ["FR", 4], ["DE", 3], ["PT", 2], ["NL", 1], ["IT", 1], [null, 4]] as const;
const AGE = [["18-24", 24], ["25-34", 28], ["35-44", 18], ["45-54", 12], ["55-64", 8], ["65+", 4], ["14-17", 2], [null, 4]] as const;
const HOUR = [[9, 3], [10, 6], [11, 9], [12, 10], [13, 7], [14, 4], [15, 4], [16, 6], [17, 8], [18, 9], [19, 8], [20, 5], [21, 3], [22, 1]] as const;

export const DEMO_FIRST_DAY = "2026-01-01";

interface Sim {
  activity: ActivityRow[];
  runs: RouteRunRow[];
  views: ViewRow[];
  people: number;
}

let cache: { key: string; sim: Sim } | null = null;

/** Un año de actividad inventada para Ceuta hasta `today`. */
export function simulate(places: Place[], routes: string[], today: string): Sim {
  const key = `${today}|${places.length}`;
  if (cache?.key === key) return cache.sim;
  const r = rng(51001);
  const stampable = places.filter((p) => p.status === "published" && p.kind !== "shop");
  // Los primeros del catálogo (los más conocidos) atraen más gente.
  const weight = new Map(stampable.map((p, i) => [p.slug, 1 + 6 / (1 + i * 0.35)]));
  const profiles: { visitorType: string | null; country: string | null; age: string | null }[] = [];
  const activity: ActivityRow[] = [];
  const runs: RouteRunRow[] = [];
  const views: ViewRow[] = [];

  for (let d = DEMO_FIRST_DAY, i = 0; d <= today; d = addDays(d, 1), i++) {
    const month = Number(d.slice(5, 7));
    const dow = new Date(`${d}T12:00:00Z`).getUTCDay();
    const season = month === 7 || month === 8 ? 2 : month === 6 || month === 9 ? 1.5 : month === 12 ? 1.3 : 1;
    const weekend = dow === 0 || dow === 6 ? 1.45 : 1;
    const growth = 0.55 + Math.min(1, i / 300) * 0.6;
    const n = Math.round(26 * season * weekend * growth * (0.75 + r() * 0.5));
    const live = stampable.filter(
      (p) => p.kind !== "event" || (p.startsAt && p.endsAt && d >= p.startsAt.slice(0, 10) && d <= p.endsAt.slice(0, 10)),
    );
    const todayViews = new Map<string, number>();
    for (let j = 0; j < n; j++) {
      let person: number;
      if (profiles.length > 30 && r() < 0.3) person = Math.floor(r() * profiles.length);
      else {
        person = profiles.length;
        profiles.push({ visitorType: pick(r, VISITOR), country: pick(r, COUNTRY), age: pick(r, AGE) });
      }
      const prof = profiles[person];
      const visits = 1 + Math.floor(r() * r() * 4);
      const seen = new Set<string>();
      for (let v = 0; v < visits; v++) {
        const place = pick(r, live.map((p) => [p, weight.get(p.slug) ?? 1] as const));
        if (seen.has(place.slug)) continue;
        seen.add(place.slug);
        const h = pick(r, HOUR);
        const m = Math.floor(r() * 60);
        activity.push({
          person,
          place: place.slug,
          neighborhood: place.neighborhood,
          at: `${d}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
          ...prof,
        });
        todayViews.set(place.slug, (todayViews.get(place.slug) ?? 0) + 2 + Math.floor(r() * 4));
      }
      if (routes.length && r() < 0.12) {
        const done = r() < 0.55;
        runs.push({ person, started: d, finished: done ? addDays(d, r() < 0.8 ? 0 : 1) : null });
      }
    }
    for (const [place, v] of todayViews) views.push({ place, day: d, views: v });
  }
  const sim = { activity, runs, views, people: profiles.length };
  cache = { key, sim };
  return sim;
}

/** Cuentas inventadas para la pestaña «Personas» (solo Admin Mapin). */
export function demoPeople(total: number, today: string): Person[] {
  const r = rng(7);
  return Array.from({ length: 60 }, (_, i) => {
    const anonymous = r() < 0.7;
    const created = addDays(today, -Math.floor(r() * 340) - 1);
    const hex = Array.from({ length: 8 }, () => Math.floor(r() * 16).toString(16)).join("");
    return {
      id: `${hex}-0000-4000-8000-000000000000`,
      email: anonymous ? null : `persona${String(total - i).padStart(4, "0")}@ejemplo.com`,
      anonymous,
      createdAt: `${created}T10:00:00Z`,
      lastSeen: r() < 0.85 ? `${addDays(created, Math.floor(r() * 30))}T18:00:00Z` : null,
      stamps: Math.floor(r() * r() * 30),
      consent: r() < 0.55,
    };
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export const demoStaffSeed: StaffMember[] = [
  { email: "editora@ejemplo.org", city: "ceuta", cityName: "Ceuta", role: "editor", organization: "Ejemplo: oficina de turismo", createdAt: "2026-12-10T10:00:00Z" },
  { email: "consulta@ejemplo.org", city: "ceuta", cityName: "Ceuta", role: "lector", organization: "Ejemplo: área de comercio", createdAt: "2026-12-12T10:00:00Z" },
];
