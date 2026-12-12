import { validateCheckIn, type CheckInRequest } from "../checkin-rules";
import type { Catalog, CheckIn } from "../types";
import type { CheckInOutcome, PassportStore } from "./types";

const KEY = "mapin:cartilla:v1";

/** En modo demo cualquier cartel usa el token "demo". */
export const DEMO_TOKEN = "demo";

export function createDemoStore(catalog: Catalog): PassportStore {
  const read = (): CheckIn[] => {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? "[]") as CheckIn[];
    } catch {
      return [];
    }
  };
  return {
    async load() {
      return read();
    },
    async checkIn(req: CheckInRequest): Promise<CheckInOutcome> {
      const place = catalog.places.find((p) => p.slug === req.place);
      const v = validateCheckIn(place, req, (_p, t) => t === DEMO_TOKEN);
      if (!v.ok) return v;
      const all = read();
      const existing = all.find((c) => c.place === req.place);
      if (existing) return { ok: true, checkIn: existing, alreadyHad: true };
      const checkIn: CheckIn = { place: req.place, method: req.method, at: new Date().toISOString() };
      localStorage.setItem(KEY, JSON.stringify([...all, checkIn]));
      return { ok: true, checkIn, alreadyHad: false };
    },
  };
}
