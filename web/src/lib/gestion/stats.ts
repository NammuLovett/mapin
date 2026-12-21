import type { Bucket, Cell, GestionStats } from "./types";

/**
 * Estadísticas de la gestión calculadas en el navegador (modo demo).
 * Mismas reglas que gestion_stats() en SQL: solo visitas de quien ha consentido, y cualquier
 * casilla con menos de K personas distintas sale a null. Los perfiles que no llegan a K se suman en «otros».
 */
export const K = 10;

/** Una visita: persona (número interno), sitio, barrio y hora local de Ceuta. */
export interface ActivityRow {
  person: number;
  place: string;
  neighborhood: string | null;
  /** «2026-12-01T11:20» en hora de Ceuta. */
  at: string;
  visitorType: string | null;
  country: string | null;
  age: string | null;
}

export interface RouteRunRow {
  person: number;
  started: string; // YYYY-MM-DD
  finished: string | null;
}

export interface ViewRow {
  place: string;
  day: string;
  views: number;
}

const day = (at: string) => at.slice(0, 10);

/** Primer día del cubo: el propio día, el lunes de su semana o el día 1 del mes. */
export function bucketKey(d: string, bucket: Bucket): string {
  if (bucket === "day") return d;
  if (bucket === "month") return `${d.slice(0, 7)}-01`;
  const t = new Date(`${d}T12:00:00Z`);
  const dow = (t.getUTCDay() + 6) % 7; // lunes = 0
  t.setUTCDate(t.getUTCDate() - dow);
  return t.toISOString().slice(0, 10);
}

export function addDays(d: string, n: number): string {
  const t = new Date(`${d}T12:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}

/** Todos los cubos del periodo, también los vacíos (para que la gráfica no se salte huecos). */
export function bucketsBetween(from: string, to: string, bucket: Bucket): string[] {
  const out: string[] = [];
  let k = bucketKey(from, bucket);
  while (k <= to) {
    out.push(k);
    if (bucket === "day") k = addDays(k, 1);
    else if (bucket === "week") k = addDays(k, 7);
    else {
      const [y, m] = k.split("-").map(Number);
      k = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
    }
  }
  return out;
}

const hide = (people: number, value: number): Cell => (people >= K ? value : null);

function groupPeople<T>(rows: ActivityRow[], key: (r: ActivityRow) => T) {
  const m = new Map<T, { people: Set<number>; visits: number }>();
  for (const r of rows) {
    const k = key(r);
    const g = m.get(k) ?? { people: new Set<number>(), visits: 0 };
    g.people.add(r.person);
    g.visits++;
    m.set(k, g);
  }
  return m;
}

function daypart(at: string) {
  const h = Number(at.slice(11, 13));
  if (h < 6) return "noche";
  if (h < 12) return "manana";
  if (h < 16) return "mediodia";
  if (h < 21) return "tarde";
  return "noche";
}

function dimension(perPerson: ActivityRow[], key: (r: ActivityRow) => string | null) {
  const m = new Map<string, number>();
  for (const r of perPerson) {
    const k = key(r) ?? "sin_dato";
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  const out: { key: string; people: number }[] = [];
  let others = 0;
  for (const [k, n] of m) {
    if (n >= K) out.push({ key: k, people: n });
    else others += n;
  }
  if (others >= K) out.push({ key: "otros", people: others });
  return out.sort((a, b) => b.people - a.people);
}

export function computeStats(
  activity: ActivityRow[],
  runs: RouteRunRow[],
  views: ViewRow[],
  from: string,
  to: string,
  bucket: Bucket,
): GestionStats {
  const act = activity.filter((r) => day(r.at) >= from && day(r.at) <= to);
  const people = new Set(act.map((r) => r.person)).size;

  const daysBy = new Map<number, Set<string>>();
  for (const r of act) daysBy.set(r.person, (daysBy.get(r.person) ?? new Set()).add(day(r.at)));
  const returning = [...daysBy.values()].filter((s) => s.size >= 2).length;

  const started = runs.filter((r) => r.started >= from && r.started <= to);
  const finished = runs.filter((r) => r.finished && r.finished >= from && r.finished <= to);
  const distinct = (rs: RouteRunRow[]) => new Set(rs.map((r) => r.person)).size;

  const viewsIn = views.filter((v) => v.day >= from && v.day <= to);
  const viewsBy = new Map<string, number>();
  for (const v of viewsIn) viewsBy.set(v.place, (viewsBy.get(v.place) ?? 0) + v.views);

  const perPerson = [...new Map(act.map((r) => [r.person, r])).values()];
  const cells = <T,>(m: Map<T, { people: Set<number>; visits: number }>) =>
    [...m].map(([k, g]) => ({ k, people: hide(g.people.size, g.people.size), visits: hide(g.people.size, g.visits) }));

  return {
    k: K,
    from,
    to,
    bucket,
    totals: {
      people: hide(people, people),
      visits: hide(people, act.length),
      returning: hide(people, returning),
      views: viewsIn.reduce((s, v) => s + v.views, 0),
      routesStarted: hide(distinct(started), started.length),
      routesFinished: hide(distinct(finished), finished.length),
    },
    series: cells(groupPeople(act, (r) => bucketKey(day(r.at), bucket)))
      .map(({ k, people, visits }) => ({ key: k, people, visits }))
      .sort((a, b) => a.key.localeCompare(b.key)),
    places: cells(groupPeople(act, (r) => r.place)).map(({ k, people, visits }) => ({ slug: k, people, visits })),
    neighborhoods: cells(groupPeople(act.filter((r) => r.neighborhood), (r) => r.neighborhood!)).map(({ k, people, visits }) => ({
      slug: k,
      people,
      visits,
    })),
    weekdays: cells(groupPeople(act, (r) => String(((new Date(`${day(r.at)}T12:00:00Z`).getUTCDay() + 6) % 7) + 1)))
      .map(({ k, people }) => ({ key: k, people }))
      .sort((a, b) => a.key.localeCompare(b.key)),
    dayparts: cells(groupPeople(act, (r) => daypart(r.at))).map(({ k, people }) => ({ key: k, people })),
    views: [...viewsBy].map(([slug, v]) => ({ slug, views: v })),
    visitorTypes: dimension(perPerson, (r) => r.visitorType),
    countries: dimension(perPerson, (r) => r.country),
    ages: dimension(perPerson, (r) => r.age).sort((a, b) => a.key.localeCompare(b.key)),
  };
}

/** Rellena con ceros los cubos sin actividad. Los ocultos (null) siguen ocultos. */
export function fullSeries(s: GestionStats) {
  const by = new Map(s.series.map((x) => [x.key, x]));
  return bucketsBetween(s.from, s.to, s.bucket).map((key) => by.get(key) ?? { key, people: 0 as Cell, visits: 0 as Cell });
}

/** CSV para Excel en español: punto y coma, coma decimal y BOM para las tildes. Casilla oculta: texto. */
export function toCsv(header: string[], rows: (string | number | null)[][], hidden = `<${K}`): string {
  const cell = (v: string | number | null) => {
    const s = v === null ? hidden : typeof v === "number" ? String(v).replace(".", ",") : v;
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "\uFEFF" + [header, ...rows].map((r) => r.map(cell).join(";")).join("\r\n") + "\r\n";
}

export type PeriodPreset = "7d" | "30d" | "90d" | "12m" | "year" | "custom";

/** Periodo de un atajo, contando hasta hoy (incluido). */
export function presetRange(preset: Exclude<PeriodPreset, "custom">, today: string): { from: string; to: string } {
  switch (preset) {
    case "7d":
      return { from: addDays(today, -6), to: today };
    case "30d":
      return { from: addDays(today, -29), to: today };
    case "90d":
      return { from: addDays(today, -89), to: today };
    case "12m":
      return { from: addDays(today, -364), to: today };
    case "year":
      return { from: `${today.slice(0, 4)}-01-01`, to: today };
  }
}

/** Cubo que mejor se lee para un periodo: días hasta ~2 meses, semanas hasta ~6 meses, luego meses. */
export function defaultBucket(from: string, to: string): Bucket {
  const days = (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;
  return days <= 62 ? "day" : days <= 190 ? "week" : "month";
}

/** Hoy en Ceuta (YYYY-MM-DD). */
export function todayInCeuta(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
