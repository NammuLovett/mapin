import { describe, expect, it } from "vitest";
import { ceuta } from "@/data/ceuta";
import { computeProgress } from "@/lib/progress";
import { pickForNow } from "@/lib/recommend";
import { campaignProgress, isPinFormat, nextShopAction, validateShopUse } from "@/lib/shops";
import { checkCoupon, couponPayload, demoSecretFor, parseEuros, slotOf } from "@/lib/coupon";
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

  it("el PIN de la tienda son 4 a 6 cifras", () => {
    expect(isPinFormat("1234")).toBe(true);
    expect(isPinFormat("123456")).toBe(true);
    expect(isPinFormat("123")).toBe(false);
    expect(isPinFormat("12a4")).toBe(false);
    expect(isPinFormat("")).toBe(false);
  });

  it("el QR del cupón caduca, va firmado y es de una tienda", async () => {
    const key = { key: "11111111-2222-3333-4444-555555555555", secret: demoSecretFor("11111111-2222-3333-4444-555555555555") };
    const t0 = new Date("2026-12-16T12:00:01Z");
    const qr = await couponPayload(key, "baharat", slotOf(t0));
    const secretFor = (k: string) => (k === key.key ? key.secret : null);
    expect(await checkCoupon(qr, "baharat", secretFor, t0)).toMatchObject({ ok: true });
    expect(await checkCoupon(qr, "baharat", secretFor, new Date("2026-12-16T12:00:25Z"))).toMatchObject({ ok: true });
    expect(await checkCoupon(qr, "baharat", secretFor, new Date("2026-12-16T12:00:45Z"))).toMatchObject({ reason: "expired" });
    expect(await checkCoupon(qr, "otra-tienda", secretFor, t0)).toMatchObject({ reason: "wrong_shop" });
    expect(await checkCoupon(qr.slice(0, -1) + (qr.endsWith("0") ? "1" : "0"), "baharat", secretFor, t0)).toMatchObject({ reason: "bad_signature" });
    expect(await checkCoupon("hola", "baharat", secretFor, t0)).toMatchObject({ reason: "bad_qr" });
  });

  it("el importe es obligatorio y se lee en euros", () => {
    expect(parseEuros("12,50")).toBe(1250);
    expect(parseEuros("12.5 €")).toBe(1250);
    expect(parseEuros("0")).toBeNull();
    expect(parseEuros("")).toBeNull();
    expect(parseEuros("abc")).toBeNull();
    expect(parseEuros("99999")).toBeNull();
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

describe("mini web de la tienda", () => {
  it("resume canjes por día y mes con el importe", async () => {
    const { summarize } = await import("@/lib/shop-desk");
    const s = summarize([
      { at: "2026-12-16T10:00:00Z", kind: "perk", amountCents: 1250 },
      { at: "2026-12-16T18:00:00Z", kind: "purchase", amountCents: 800 },
      { at: "2026-11-30T23:30:00Z", kind: "purchase", amountCents: 500 }, // ya es 1-12 en Ceuta
    ]);
    expect(s.days[0]).toEqual({ key: "2026-12-16", count: 2, perks: 1, totalCents: 2050 });
    expect(s.days[1].key).toBe("2026-12-01");
    expect(s.months).toEqual([{ key: "2026-12", count: 3, perks: 1, totalCents: 2550 }]);
  });
});
