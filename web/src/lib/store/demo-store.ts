import { validateCheckIn, type CheckInRequest } from "../checkin-rules";
import { validateShopUse } from "../shops";
import type { Catalog, CheckIn, ShopUse } from "../types";
import type { CheckInOutcome, PassportStore, ShopUseOutcome, ShopUseRequest } from "./types";

const KEY = "mapin:cartilla:v1";
const SHOP_KEY = "mapin:comercio:v1";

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
    async loadShopUses() {
      return readUses();
    },
    async confirmShopUse(req: ShopUseRequest): Promise<ShopUseOutcome> {
      const place = catalog.places.find((p) => p.slug === req.place);
      const uses = readUses();
      const v = validateShopUse(place, req.kind, { checkIns: read(), uses, position: req.position });
      if (!v.ok) return v;
      const use: ShopUse = { place: req.place, kind: req.kind, at: new Date().toISOString() };
      localStorage.setItem(SHOP_KEY, JSON.stringify([...uses, use]));
      return { ok: true, use };
    },
  };
}
