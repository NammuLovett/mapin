import { describe, expect, it } from "vitest";
import { CAMPAIGN_DAYS, CAMPAIGN_FIRST_DAY, demoCampaign, demoShops, simulatePurchases } from "@/data/camara-demo";
import { ceuta } from "@/data/ceuta";
import { campaignStats, rowsInWeek, toCsv } from "@/lib/campaign-stats";

const shops = demoShops.map((s) => ({ slug: s.slug, name: s.name, rubro: s.rubro }));
const opts = { firstDay: CAMPAIGN_FIRST_DAY, days: CAMPAIGN_DAYS, distinctShops: 5 };

describe("demo de la Cámara", () => {
  it("tiene 20 comercios de ejemplo que no entran en el catálogo real", () => {
    expect(demoShops).toHaveLength(20);
    const real = new Set(ceuta.places.map((p) => p.slug));
    expect(demoShops.some((s) => real.has(s.slug))).toBe(false);
    expect(ceuta.campaigns ?? []).toHaveLength(0);
    expect(demoCampaign.distinctShops).toBe(5);
  });

  it("la simulación es siempre la misma y cae dentro de la campaña", () => {
    const a = simulatePurchases();
    expect(simulatePurchases()).toEqual(a);
    const last = rowsInWeek(a, CAMPAIGN_FIRST_DAY, 6);
    expect(a.every((r) => r.day >= CAMPAIGN_FIRST_DAY && r.day <= "2027-04-25")).toBe(true);
    expect(last.length).toBeGreaterThan(0);
  });
});

describe("resultados de campaña", () => {
  const rows = [
    ...["cafe-la-esquina", "panaderia-el-horno", "moda-levante", "bar-la-terraza", "casa-y-menaje"].map((shop, i) => ({
      day: `2027-03-1${5 + i}`,
      shop,
      amount: 10,
      participant: 1,
    })),
    { day: "2027-03-15", shop: "cafe-la-esquina", amount: 4.5, participant: 2 },
    { day: "2027-03-22", shop: "cafe-la-esquina", amount: 5.5, participant: 2 },
  ];

  it("cuenta compras, importes, personas y quién entra en el sorteo", () => {
    const s = campaignStats(rows, shops, opts);
    expect(s.purchases).toBe(7);
    expect(s.amount).toBe(60);
    expect(s.participants).toBe(2);
    expect(s.qualified).toBe(1);
    expect(s.funnel.map((f) => f.people)).toEqual([1, 0, 0, 0, 1]);
    expect(s.shopsWithSales).toBe(5);
    expect(s.byShop[0]).toMatchObject({ slug: "cafe-la-esquina", purchases: 3, amount: 20, people: 2 });
    expect(s.byDay).toHaveLength(42);
    expect(s.byWeek.map((w) => w.purchases)).toEqual([6, 1, 0, 0, 0, 0]);
  });

  it("filtra por semana", () => {
    expect(rowsInWeek(rows, CAMPAIGN_FIRST_DAY, 2)).toHaveLength(1);
    expect(rowsInWeek(rows, CAMPAIGN_FIRST_DAY, null)).toHaveLength(7);
  });

  it("el CSV usa punto y coma y coma decimal, y escapa comillas", () => {
    const csv = toCsv(["a", "b"], [["Bar \"La\"; Terraza", 4.5]]);
    expect(csv).toBe('\uFEFFa;b\r\n"Bar ""La""; Terraza";4,5\r\n');
  });
});
