import { describe, expect, it } from "vitest";
import { ceuta } from "@/data/ceuta";
import { computeProgress, newlyCompleted } from "@/lib/progress";
import type { CheckIn } from "@/lib/types";

const at = "2026-12-01T10:00:00Z";
const ci = (...places: string[]): CheckIn[] => places.map((place) => ({ place, method: "gps", at }));
const centro = ceuta.collections.find((c) => c.slug === "barrio-centro")!.places;

describe("computeProgress", () => {
  it("empieza en Turista sin sellos", () => {
    const p = computeProgress(ceuta, []);
    expect(p.stamps).toBe(0);
    expect(p.level.name).toBe("Turista");
    expect(p.nextLevel?.name).toBe("Explorador");
  });

  it("no cuenta eventos como sellos de la cartilla", () => {
    const p = computeProgress(ceuta, ci("mercadillo-navideno-2026"));
    expect(p.stamps).toBe(0);
  });

  it("un sello suelto en varios barrios no sube de nivel", () => {
    const sueltos = ceuta.collections
      .filter((c) => c.kind === "neighborhood")
      .map((c) => c.places[0]);
    const p = computeProgress(ceuta, ci(...sueltos));
    expect(p.completedNeighborhoods).toBe(0);
    expect(p.level.name).toBe("Turista");
  });

  it("sube a Explorador al completar un barrio", () => {
    const almost = computeProgress(ceuta, ci(...centro.slice(0, -1)));
    expect(almost.level.name).toBe("Turista");
    const p = computeProgress(ceuta, ci(...centro));
    expect(p.completedNeighborhoods).toBe(1);
    expect(p.level.name).toBe("Explorador");
  });

  it("Vecino pide 3 barrios completos y 1 reto, sin esperar días", () => {
    const barrios = ceuta.collections
      .filter((c) => c.kind === "neighborhood")
      .slice(0, 3)
      .flatMap((c) => c.places);
    const reto = ceuta.collections.find((c) => c.kind !== "neighborhood")!.places;
    // Con el catálogo actual, tres barrios ya completan alguna ruta o tema, así que
    // para probar «sin reto» quitamos los retos del catálogo.
    const sinRetos = { ...ceuta, collections: ceuta.collections.filter((c) => c.kind === "neighborhood") };
    const soloBarrios = computeProgress(sinRetos, ci(...barrios), new Date("2026-12-01"));
    expect(soloBarrios.completedNeighborhoods).toBe(3);
    expect(soloBarrios.level.name).toBe("Explorador"); // falta el reto
    const p = computeProgress(ceuta, ci(...barrios, ...reto), new Date("2026-12-01"));
    expect(p.completedChallenges).toBeGreaterThanOrEqual(1);
    expect(p.level.name).toBe("Vecino");
  });
});

describe("newlyCompleted", () => {
  it("detecta la colección que se completa con el último sello", () => {
    const before = ci(...centro.slice(0, -1));
    const done = newlyCompleted(ceuta, before, centro.at(-1)!);
    expect(done.map((c) => c.slug)).toEqual(["barrio-centro"]);
  });

  it("no repite si el sello ya estaba", () => {
    expect(newlyCompleted(ceuta, ci(...centro), centro[0])).toEqual([]);
  });
});
