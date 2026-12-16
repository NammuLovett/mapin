import { validateCheckIn, type CheckInRequest } from "../checkin-rules";
import type { Catalog, CheckIn, Visit } from "../types";
import { canRevisit, cityDay } from "../visits";
import type { CheckInOutcome, PassportStore } from "./types";

const KEY = "mapin:cartilla:v1";
const VISITS_KEY = "mapin:visitas:v1";

function readList<T>(key: string): T[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "[]") as T[];
  } catch {
    return [];
  }
}

/** Modo demo: las mismas reglas que check_in() en Supabase, guardadas en este navegador. */
export function createDemoStore(catalog: Catalog): PassportStore {
  return {
    async load() {
      const checkIns = readList<CheckIn>(KEY);
      let visits = readList<Visit>(VISITS_KEY);
      // Cartillas de antes del contador: su sello cuenta como primera visita.
      const missing = checkIns.filter((c) => {
        const p = catalog.places.find((x) => x.slug === c.place);
        return p && canRevisit(p) && c.method === "gps" && !visits.some((v) => v.place === c.place);
      });
      if (missing.length) {
        visits = [...visits, ...missing.map((c) => ({ place: c.place, at: c.at }))];
        localStorage.setItem(VISITS_KEY, JSON.stringify(visits));
      }
      return { checkIns, visits };
    },
    async checkIn(req: CheckInRequest): Promise<CheckInOutcome> {
      const place = catalog.places.find((p) => p.slug === req.place);
      const v = validateCheckIn(place, req);
      if (!v.ok) return v;
      const revisitable = !!place && canRevisit(place) && req.method === "gps";
      const all = readList<CheckIn>(KEY);
      const visits = readList<Visit>(VISITS_KEY);
      const now = new Date().toISOString();
      const count = () => visits.filter((x) => x.place === req.place).length;
      const existing = all.find((c) => c.place === req.place);
      if (existing) {
        if (!revisitable) return { ok: true, checkIn: existing, alreadyHad: true, visitAdded: false, visitedToday: false, visits: 0 };
        const today = cityDay(now);
        if (visits.some((x) => x.place === req.place && cityDay(x.at) === today)) {
          return { ok: true, checkIn: existing, alreadyHad: true, visitAdded: false, visitedToday: true, visits: count() };
        }
        visits.push({ place: req.place, at: now });
        localStorage.setItem(VISITS_KEY, JSON.stringify(visits));
        return { ok: true, checkIn: existing, alreadyHad: true, visitAdded: true, visitedToday: false, visits: count() };
      }
      const checkIn: CheckIn = { place: req.place, method: req.method, at: now };
      localStorage.setItem(KEY, JSON.stringify([...all, checkIn]));
      if (revisitable) {
        visits.push({ place: req.place, at: now });
        localStorage.setItem(VISITS_KEY, JSON.stringify(visits));
      }
      return { ok: true, checkIn, alreadyHad: false, visitAdded: revisitable, visitedToday: false, visits: revisitable ? count() : 0 };
    },
  };
}
