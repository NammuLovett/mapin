import { describe, expect, it } from "vitest";
import { ceuta } from "@/data/ceuta";
import { simulate } from "@/lib/gestion/demo";
import { blankPlace as blankPlaceForTest } from "@/lib/gestion/blank";
import { slugify, validatePlace } from "@/lib/gestion/data";
import { K, bucketKey, bucketsBetween, computeStats, defaultBucket, fullSeries, presetRange, toCsv, type ActivityRow } from "@/lib/gestion/stats";
import { ceutaLocalToIso, isoToCeutaLocal } from "@/lib/gestion/time";

const row = (person: number, at: string, extra: Partial<ActivityRow> = {}): ActivityRow => ({
  person,
  place: "plaza-de-africa",
  neighborhood: "centro",
  at,
  visitorType: "visitor",
  country: "ES",
  age: "25-34",
  ...extra,
});

describe("estadísticas de gestión", () => {
  it("oculta lo que tiene menos de K personas, también los totales", () => {
    const few = Array.from({ length: K - 1 }, (_, i) => row(i, "2026-12-01T11:00"));
    const s = computeStats(few, [], [], "2026-12-01", "2026-12-31", "day");
    expect(s.totals.people).toBeNull();
    expect(s.totals.visits).toBeNull();
    expect(s.series[0].visits).toBeNull();
    expect(s.places[0].people).toBeNull();
  });

  it("cuenta personas distintas, visitas y quién repite", () => {
    const rows = [
      ...Array.from({ length: 12 }, (_, i) => row(i, "2026-12-01T11:00")),
      row(0, "2026-12-02T18:00", { place: "catedral" }),
      row(1, "2026-12-02T18:00"),
    ];
    const s = computeStats(rows, [], [], "2026-12-01", "2026-12-31", "month");
    expect(s.totals.people).toBe(12);
    expect(s.totals.visits).toBe(14);
    expect(s.totals.returning).toBe(2); // como en SQL: sale si el total de personas llega a K
    expect(s.series).toEqual([{ key: "2026-12-01", people: 12, visits: 14 }]);
    expect(s.places.find((p) => p.slug === "catedral")?.people).toBeNull();
  });

  it("los perfiles que no llegan a K van a «otros» o desaparecen", () => {
    const rows = [
      ...Array.from({ length: 10 }, (_, i) => row(i, "2026-12-01T11:00")),
      ...Array.from({ length: 6 }, (_, i) => row(100 + i, "2026-12-01T11:00", { country: "MA" })),
      ...Array.from({ length: 5 }, (_, i) => row(200 + i, "2026-12-01T11:00", { country: "GB" })),
    ];
    const s = computeStats(rows, [], [], "2026-12-01", "2026-12-01", "day");
    expect(s.countries).toEqual([
      { key: "otros", people: 11 },
      { key: "ES", people: 10 },
    ]);
  });

  it("filtra por periodo y agrupa por semana desde el lunes", () => {
    expect(bucketKey("2026-12-17", "week")).toBe("2026-12-14");
    expect(bucketKey("2026-12-17", "month")).toBe("2026-12-01");
    expect(bucketsBetween("2026-11-20", "2027-01-05", "month")).toEqual(["2026-11-01", "2026-12-01", "2027-01-01"]);
    const rows = Array.from({ length: 20 }, (_, i) => row(i, i < 10 ? "2026-11-30T10:00" : "2026-12-01T10:00"));
    const s = computeStats(rows, [], [], "2026-12-01", "2026-12-07", "day");
    expect(s.totals.people).toBe(10);
    expect(fullSeries(s)).toHaveLength(7);
  });

  it("atajos de periodo y cubo por defecto", () => {
    expect(presetRange("7d", "2026-12-17")).toEqual({ from: "2026-12-11", to: "2026-12-17" });
    expect(presetRange("year", "2026-12-17")).toEqual({ from: "2026-01-01", to: "2026-12-17" });
    expect(defaultBucket("2026-12-01", "2026-12-31")).toBe("day");
    expect(defaultBucket("2026-01-01", "2026-12-31")).toBe("month");
  });

  it("CSV para Excel: punto y coma, coma decimal y casillas ocultas", () => {
    const csv = toCsv(["Sitio", "Personas"], [["Plaza; de África", null], ["Catedral", 1.5]]);
    expect(csv).toBe('\uFEFFSitio;Personas\r\n"Plaza; de África";<10\r\nCatedral;1,5\r\n');
  });

  it("los datos simulados salen iguales cada vez y con volumen suficiente", () => {
    const a = simulate(ceuta.places, ["ruta-historia"], "2026-12-17");
    const s = computeStats(a.activity, a.runs, a.views, "2026-11-18", "2026-12-17", "day");
    expect(s.totals.people).toBeGreaterThan(300);
    expect(s.series.every((x) => x.visits !== null)).toBe(true);
  });
});

describe("editor de sitios", () => {
  it("slug a partir del nombre", () => {
    expect(slugify("Playa de la Ribera")).toBe("playa-de-la-ribera");
    expect(slugify("  Árbol  Ñandú! ")).toBe("arbol-nandu");
  });

  it("mismas comprobaciones que gestion_save_place()", () => {
    const center = ceuta.city.center;
    const p = { ...blankPlaceForTest("fixed"), slug: "x-y", name: "X" };
    expect(validatePlace(p, center)).toBe("location_required");
    expect(validatePlace({ ...p, location: { lat: 40.4, lng: -3.7 } }, center)).toBe("too_far_from_city");
    expect(validatePlace({ ...p, location: { lat: 35.889, lng: -5.31 } }, center)).toBeNull();
    const ev = { ...blankPlaceForTest("event"), slug: "ev", name: "Ev", location: { lat: 35.889, lng: -5.31 } };
    expect(validatePlace(ev, center)).toBe("event_dates_required");
    expect(validatePlace({ ...ev, startsAt: "2027-01-10T09:00:00Z", endsAt: "2027-01-10T13:00:00Z" }, center)).toBeNull();
    expect(validatePlace({ ...p, slug: "Con Tilde" }, center)).toBe("bad_slug");
  });

  it("fechas de eventos en hora de Ceuta, con horario de invierno y de verano", () => {
    expect(ceutaLocalToIso("2027-01-10T10:00")).toBe("2027-01-10T09:00:00.000Z");
    expect(ceutaLocalToIso("2027-07-10T10:00")).toBe("2027-07-10T08:00:00.000Z");
    expect(isoToCeutaLocal("2027-07-10T08:00:00.000Z")).toBe("2027-07-10T10:00");
    expect(ceutaLocalToIso("")).toBeNull();
  });
});
