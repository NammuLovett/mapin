import { describe, expect, it } from "vitest";
import { ceuta } from "@/data/ceuta";
import type { Catalog, CheckIn, Place, Visit } from "@/lib/types";
import {
  canRevisit,
  cityDay,
  favourite,
  regulars,
  seriesProgress,
  streakOf,
  timeline,
  visitedToday,
  yearSummary,
} from "@/lib/visits";

const playa = ceuta.places.find((p) => p.kind === "fixed" && p.location)!;
const otra = ceuta.places.find((p) => p.kind === "fixed" && p.location && p.slug !== playa.slug)!;
const v = (place: string, at: string): Visit => ({ place, at });
const ci = (place: string, at: string): CheckIn => ({ place, method: "gps", at });

/** Catálogo con tres ediciones de la romería para probar la racha. */
function withEditions(): Catalog {
  const base = ceuta.places.find((p) => p.slug === "romeria-san-antonio-2027")!;
  const ed = (year: number): Place => ({
    ...base,
    slug: `romeria-san-antonio-${year}`,
    startsAt: `${year}-06-13T09:00:00+02:00`,
    endsAt: `${year}-06-13T21:00:00+02:00`,
  });
  return { ...ceuta, places: [...ceuta.places.filter((p) => p.series !== "romeria-san-antonio"), ed(2025), ed(2026), ed(2027), ed(2028)] };
}

describe("visitas", () => {
  it("solo los sitios con lugar fijo llevan contador", () => {
    expect(canRevisit(playa)).toBe(true);
    expect(canRevisit(ceuta.places.find((p) => p.kind === "custom")!)).toBe(false);
    expect(canRevisit(ceuta.places.find((p) => p.kind === "event")!)).toBe(false);
  });

  it("el día es el de Ceuta: las 23:30 UTC del 31 de diciembre ya son 1 de enero", () => {
    expect(cityDay("2026-12-31T23:30:00Z")).toBe("2027-01-01");
    const visits = [v(playa.slug, "2026-12-31T23:30:00Z")];
    expect(visitedToday(visits, playa.slug, new Date("2027-01-01T10:00:00Z"))).toBe(true);
    expect(visitedToday(visits, playa.slug, new Date("2026-12-31T10:00:00Z"))).toBe(false);
  });

  it("sitios de siempre ordenados por visitas y favorito desde 3", () => {
    const visits = [
      v(playa.slug, "2026-07-01T10:00:00Z"),
      v(playa.slug, "2026-07-02T10:00:00Z"),
      v(otra.slug, "2026-07-01T10:00:00Z"),
      v(otra.slug, "2026-07-03T10:00:00Z"),
      v(otra.slug, "2026-07-05T10:00:00Z"),
    ];
    expect(regulars(ceuta, visits).map((r) => [r.place.slug, r.count])).toEqual([
      [otra.slug, 3],
      [playa.slug, 2],
    ]);
    expect(favourite(ceuta, visits)?.place.slug).toBe(otra.slug);
    expect(favourite(ceuta, visits.slice(0, 2))).toBeNull();
  });
});

describe("ediciones de eventos", () => {
  it("cuenta los años seguidos hacia atrás desde el último", () => {
    expect(streakOf([])).toBe(0);
    expect(streakOf([2027])).toBe(1);
    expect(streakOf([2024, 2026, 2027, 2028])).toBe(3);
  });

  it("agrupa las ediciones por serie con su año y la racha", () => {
    const cat = withEditions();
    const s = seriesProgress(cat, [
      ci("romeria-san-antonio-2025", "2025-06-13T10:00:00Z"),
      ci("romeria-san-antonio-2026", "2026-06-13T10:00:00Z"),
      ci("romeria-san-antonio-2027", "2027-06-13T10:00:00Z"),
    ]).find((x) => x.series === "romeria-san-antonio")!;
    expect(s.editions.map((e) => [e.year, e.stamped])).toEqual([
      [2025, true],
      [2026, true],
      [2027, true],
      [2028, false],
    ]);
    expect(s.streak).toBe(3);
    expect(s.name).toBe("Romería de San Antonio");
  });
});

describe("cronología", () => {
  it("mezcla primeros sellos, vueltas y ediciones, de lo más nuevo a lo más viejo", () => {
    const checkIns = [ci(playa.slug, "2026-07-01T10:00:00Z"), ci("romeria-san-antonio-2027", "2027-06-13T10:00:00Z")];
    const visits = [v(playa.slug, "2026-07-01T10:00:00Z"), v(playa.slug, "2026-08-01T10:00:00Z")];
    const t = timeline(ceuta, checkIns, visits);
    expect(t.map((e) => e.type)).toEqual(["edition", "visit", "first"]);
    expect(t[1]).toMatchObject({ type: "visit", n: 2 });
    expect(t[0]).toMatchObject({ type: "edition", year: 2027 });
  });

  it("resumen del año: sellos nuevos y vueltas (sin contar el día del primer sello)", () => {
    const checkIns = [ci(playa.slug, "2026-07-01T10:00:00Z")];
    const visits = [v(playa.slug, "2026-07-01T10:00:00Z"), v(playa.slug, "2026-08-01T10:00:00Z"), v(playa.slug, "2027-01-02T10:00:00Z")];
    expect(yearSummary(ceuta, checkIns, visits, 2026)).toMatchObject({ stamps: 1, visits: 1 });
  });
});
