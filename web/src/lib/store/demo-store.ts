import { validateCheckIn, type CheckInRequest } from "../checkin-rules";
import { demoSecretFor } from "../coupon";
import { PIN_MAX_FAILS, validateShopUse } from "../shops";
import type { Catalog, CheckIn, ShopUse } from "../types";
import type { CheckInOutcome, PassportStore, ShopUseOutcome, ShopUseRequest } from "./types";

const KEY = "mapin:cartilla:v1";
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
      const v = validateCheckIn(place, req);
      if (!v.ok) return v;
      const all = read();
      const existing = all.find((c) => c.place === req.place);
      if (existing) return { ok: true, checkIn: existing, alreadyHad: true };
      const checkIn: CheckIn = { place: req.place, method: req.method, at: new Date().toISOString() };
      localStorage.setItem(KEY, JSON.stringify([...all, checkIn]));
      return { ok: true, checkIn, alreadyHad: false };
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
      const v = validateShopUse(place, req.kind, { checkIns: read(), uses, position: req.position });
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
