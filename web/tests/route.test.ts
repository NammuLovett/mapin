import { describe, expect, it } from "vitest";
import { ceuta } from "@/data/ceuta";
import { buildRoute, directionsUrl, isRoute, walkMinutes } from "@/lib/route";

const ruta = ceuta.collections.find((c) => c.slug === "ruta-expres-48h")!;

describe("modo ruta", () => {
  it("la Exprés 48 h es una ruta y los barrios no", () => {
    expect(isRoute(ruta)).toBe(true);
    expect(ceuta.collections.filter((c) => c.kind === "neighborhood").some(isRoute)).toBe(false);
  });

  it("numera las paradas en el orden de la colección", () => {
    const r = buildRoute(ruta, ceuta.places, new Set());
    expect(r.stops.map((s) => s.place.slug)).toEqual(ruta.places);
    expect(r.stops.map((s) => s.n)).toEqual(ruta.places.map((_, i) => i + 1));
    expect(r.next?.place.slug).toBe(ruta.places[0]);
    expect(r.done).toBe(0);
  });

  it("la siguiente parada es la primera sin sellar", () => {
    const r = buildRoute(ruta, ceuta.places, new Set([ruta.places[0], ruta.places[2]]));
    expect(r.next?.place.slug).toBe(ruta.places[1]);
    expect(r.done).toBe(2);
  });

  it("sin paradas pendientes, la ruta está completa", () => {
    const r = buildRoute(ruta, ceuta.places, new Set(ruta.places));
    expect(r.next).toBeNull();
    expect(r.done).toBe(r.total);
  });

  it("las costumbres no suman metros y la primera parada no tiene tramo", () => {
    const r = buildRoute(ruta, ceuta.places, new Set());
    expect(r.stops[0].leg).toBeNull();
    for (const s of r.stops) if (!s.place.location) expect(s.leg).toBeNull();
    const sum = r.stops.reduce((a, s) => a + (s.leg ?? 0), 0);
    expect(r.meters).toBeCloseTo(sum);
    expect(r.meters).toBeGreaterThan(1000);
  });

  it("calcula minutos a pie y enlaces de indicaciones", () => {
    expect(walkMinutes(750)).toBe(10);
    expect(walkMinutes(10)).toBe(1);
    expect(directionsUrl({ lat: 1, lng: 2 })).toContain("route=%3B1%2C2");
    expect(directionsUrl({ lat: 1, lng: 2 }, { lat: 3, lng: 4 })).toContain("route=3%2C4%3B1%2C2");
  });
});
