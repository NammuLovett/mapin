import { checkPace, validateCheckIn, type CheckInRequest } from "../checkin-rules";
import { demoSecretFor } from "../coupon";
import { PIN_MAX_FAILS, validateShopUse } from "../shops";
import type { Catalog, CheckIn, ShopUse, Visit } from "../types";
import { canRevisit, cityDay } from "../visits";
import type { CheckInOutcome, PassportStore, ShopUseOutcome, ShopUseRequest } from "./types";

const KEY = "mapin:cartilla:v1";
const VISITS_KEY = "mapin:visitas:v1";
const SHOP_KEY = "mapin:comercio:v1";

/**
 * Modo demo (sin Supabase): PIN de prueba igual para todas las tiendas. No es un PIN real:
 * los de verdad solo viven en Supabase, cifrados, y se ponen con set_shop_pin().
 */
export const DEMO_SHOP_PIN = "1234";
const pinFails = new Map<string, number[]>();

const readUses = (): ShopUse[] => {
  try {
    return JSON.parse(localStorage.getItem(SHOP_KEY) ?? "[]") as ShopUse[];
  } catch {
    return [];
  }
};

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
      const pace = () => place && checkPace(place, { checkIns: all, visits }, catalog, new Date(now));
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
        const slow = pace();
        if (slow) return { ok: false, reason: slow };
        visits.push({ place: req.place, at: now });
        localStorage.setItem(VISITS_KEY, JSON.stringify(visits));
        return { ok: true, checkIn: existing, alreadyHad: true, visitAdded: true, visitedToday: false, visits: count() };
      }
      const tooMuch = pace();
      if (tooMuch) return { ok: false, reason: tooMuch };
      const checkIn: CheckIn = { place: req.place, method: req.method, at: now };
      localStorage.setItem(KEY, JSON.stringify([...all, checkIn]));
      if (revisitable) {
        visits.push({ place: req.place, at: now });
        localStorage.setItem(VISITS_KEY, JSON.stringify(visits));
      }
      return { ok: true, checkIn, alreadyHad: false, visitAdded: revisitable, visitedToday: false, visits: revisitable ? count() : 0 };
    },
    async couponKey() {
      // Demo: clave guardada en este navegador y secreto deducible (ver demoSecretFor).
      let key = localStorage.getItem("mapin:cupon:v1");
      if (!key) {
        key = crypto.randomUUID();
        localStorage.setItem("mapin:cupon:v1", key);
      }
      return { key, secret: demoSecretFor(key) };
    },
    async loadShopUses() {
      return readUses();
    },
    async confirmShopUse(req: ShopUseRequest): Promise<ShopUseOutcome> {
      const place = catalog.places.find((p) => p.slug === req.place);
      const uses = readUses();
      const v = validateShopUse(place, req.kind, { checkIns: readList<CheckIn>(KEY), uses, position: req.position });
      if (!v.ok) return v;
      const now = Date.now();
      const recent = (pinFails.get(req.place) ?? []).filter((t) => now - t < 15 * 60_000);
      if (recent.length >= PIN_MAX_FAILS) return { ok: false, reason: "locked" };
      if (req.pin !== DEMO_SHOP_PIN) {
        pinFails.set(req.place, [...recent, now]);
        return { ok: false, reason: "wrong_pin", left: PIN_MAX_FAILS - recent.length - 1 };
      }
      if (!(req.amountCents >= 1 && req.amountCents <= 500_000)) return { ok: false, reason: "bad_amount" };
      const use: ShopUse = { place: req.place, kind: req.kind, at: new Date().toISOString(), amountCents: req.amountCents };
      localStorage.setItem(SHOP_KEY, JSON.stringify([...uses, use]));
      return { ok: true, use };
    },
  };
}
