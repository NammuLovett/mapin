import { describe, expect, it } from "vitest";
import { ceuta } from "@/data/ceuta";
import { computeProgress, newlyCompleted } from "@/lib/progress";
import type { CheckIn } from "@/lib/types";

const at = "2026-12-01T10:00:00Z";
const ci = (...places: string[]): CheckIn[] => places.map((place) => ({ place, method: "qr", at }));
const centro = ceuta.collections.find((c) => c.slug === "barrio-centro")!.places;

describe("computeProgress", () => {
  it("empieza en Turista sin sellos", () => {
    const p = computeProgress(ceuta, []);
    expect(p.stamps).toBe(0);
    expect(p.level.name).toBe("Turista");
    expect(p.nextLevel?.name).toBe("Explorador");
  });

  it("no cuenta eventos como sellos de la cartilla", () => {
    const p = computeProgress(ceuta, ci("evento-ejemplo-revellin"));
    expect(p.stamps).toBe(0);
  });

  it("sube a Explorador con un barrio completo y dos barrios", () => {
    const onlyCentro = computeProgress(ceuta, ci(...centro));
    expect(onlyCentro.completedCollections).toBe(1);
    expect(onlyCentro.level.name).toBe("Turista"); // falta el segundo barrio
    const p = computeProgress(ceuta, ci(...centro, "fortaleza-del-hacho"));
    expect(p.level.name).toBe("Explorador");
  });

  it("Vecino exige un mes de uso", () => {
    const many = ceuta.collections
      .filter((c) => c.kind === "neighborhood")
      .slice(0, 3)
      .flatMap((c) => c.places);
    const all = [...many, "mirador-de-isabel-ii"];
    expect(computeProgress(ceuta, ci(...all), new Date("2026-12-10")).level.name).toBe("Explorador");
    expect(computeProgress(ceuta, ci(...all), new Date("2027-01-15")).level.name).toBe("Vecino");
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
