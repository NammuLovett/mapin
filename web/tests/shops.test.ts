import { describe, expect, it } from "vitest";
import { ceuta } from "@/data/ceuta";
import { computeProgress } from "@/lib/progress";
import { pickForNow } from "@/lib/recommend";
import { campaignProgress, liveCode, nextShopAction, validateShopUse } from "@/lib/shops";
import type { Campaign, CheckIn, Place, ShopUse } from "@/lib/types";

const shop = ceuta.places.find((p) => p.slug === "baharat")!;
const here = shop.location!;
const stamped: CheckIn[] = [{ place: "baharat", method: "gps", at: "2026-12-16T10:00:00Z" }];
const noon = new Date("2026-12-16T12:00:00Z");

describe("comercio local", () => {
  it("Baharat es un comercio con ventaja pendiente de confirmar", () => {
    expect(shop.kind).toBe("shop");
    expect(shop.shop?.confirmed).toBe(false);
    expect(shop.categories).toContain("comercio");
  });

  it("los comercios no cuentan para niveles ni se recomiendan", () => {
    const before = computeProgress(ceuta, []);
    const after = computeProgress(ceuta, stamped);
    expect(after.stamps).toBe(before.stamps);
    expect(after.totalStamps).toBe(before.totalStamps);
    expect(after.level.rank).toBe(before.level.rank);
    const picks = pickForNow({ places: ceuta.places, visited: new Set(), position: here, weather: null, now: noon, limit: 100 });
    expect(picks.some((p) => p.place.kind === "shop")).toBe(false);
  });

  it("el código cambia cada 10 s y depende del sello", () => {
    const a = liveCode("x|baharat", new Date("2026-12-16T12:00:01Z"));
    expect(a).toMatch(/^[A-Z0-9]{4}$/);
    expect(liveCode("x|baharat", new Date("2026-12-16T12:00:09Z"))).toBe(a);
    expect(liveCode("x|baharat", new Date("2026-12-16T12:00:11Z"))).not.toBe(a);
    expect(liveCode("y|baharat", new Date("2026-12-16T12:00:01Z"))).not.toBe(a);
  });

  it("canjear exige el sello y estar en la tienda", () => {
    const ctx = { uses: [] as ShopUse[], now: noon };
    expect(validateShopUse(shop, "perk", { ...ctx, checkIns: [], position: here })).toMatchObject({ reason: "not_stamped" });
    expect(validateShopUse(shop, "perk", { ...ctx, checkIns: stamped, position: null })).toMatchObject({ reason: "no_position" });
    expect(validateShopUse(shop, "perk", { ...ctx, checkIns: stamped, position: { lat: here.lat + 0.01, lng: here.lng } })).toMatchObject({ reason: "too_far" });
    expect(validateShopUse(shop, "perk", { ...ctx, checkIns: stamped, position: here })).toEqual({ ok: true });
  });

  it("la ventaja vale una vez y las compras una al día", () => {
    const perk: ShopUse = { place: "baharat", kind: "perk", at: "2026-12-16T11:00:00Z" };
    const ctx = { checkIns: stamped, position: here, now: noon };
    expect(validateShopUse(shop, "perk", { ...ctx, uses: [perk] })).toMatchObject({ reason: "already_used" });
    expect(validateShopUse(shop, "purchase", { ...ctx, uses: [perk] })).toMatchObject({ reason: "already_used" });
    expect(validateShopUse(shop, "purchase", { ...ctx, uses: [perk], now: new Date("2026-12-17T12:00:00Z") })).toEqual({ ok: true });
    expect(nextShopAction(shop, [], noon)).toBe("perk");
    expect(nextShopAction(shop, [perk], noon)).toBeNull();
    expect(nextShopAction(shop, [perk], new Date("2026-12-17T12:00:00Z"))).toBe("purchase");
  });

  it("una campaña cuenta comercios distintos dentro de sus fechas y rubros", () => {
    const mk = (slug: string, cats: string[]): Place => ({ ...shop, slug, categories: ["comercio", ...cats] });
    const catalog = { ...ceuta, places: [...ceuta.places, mk("bebe-1", ["bebe-infancia"]), mk("moda-1", ["moda"])] };
    const c: Campaign = {
      slug: "navidad",
      name: "Compra en Ceuta",
      organizer: "Ejemplo",
      startsAt: "2026-12-01T00:00:00Z",
      endsAt: "2027-01-06T23:59:00Z",
      distinctShops: 2,
      rubros: [],
      prize: "Sorteo",
    };
    const uses: ShopUse[] = [
      { place: "baharat", kind: "perk", at: "2026-12-10T10:00:00Z" },
      { place: "baharat", kind: "purchase", at: "2026-12-11T10:00:00Z" },
      { place: "bebe-1", kind: "purchase", at: "2026-11-20T10:00:00Z" }, // antes de la campaña
    ];
    expect(campaignProgress(c, catalog, uses)).toEqual({ done: 1, total: 2, complete: false });
    const more = [...uses, { place: "moda-1", kind: "purchase" as const, at: "2026-12-12T10:00:00Z" }];
    expect(campaignProgress(c, catalog, more).complete).toBe(true);
    expect(campaignProgress({ ...c, rubros: ["bebe-infancia"] }, catalog, more).done).toBe(0);
  });
});
