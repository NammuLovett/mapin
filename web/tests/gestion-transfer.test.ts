import { describe, expect, it } from "vitest";
import { ceuta } from "@/data/ceuta";
import { exportCsv, exportJson, MAX_ROWS, parseCsv, parseImport, planImport, templateCsv, templateJson } from "@/lib/gestion/transfer";
import type { GestionPlace } from "@/lib/gestion/types";

const places: GestionPlace[] = ceuta.places.slice(0, 8);
const center = ceuta.city.center;
const fixed = places.find((p) => p.kind === "fixed" && p.location)!;
const here = { lat: center[1], lng: center[0] };

describe("CSV", () => {
  it("lee comillas, saltos de línea y punto y coma", () => {
    expect(parseCsv('a;b\n"x;1";"di ""hola""\nadiós"\n')).toEqual([["a", "b"], ["x;1", 'di "hola"\nadiós']]);
  });
  it("detecta la coma como separador", () => {
    expect(parseCsv("a,b\n1,2")).toEqual([["a", "b"], ["1", "2"]]);
  });
});

describe("importar", () => {
  it("lo exportado en JSON vuelve a entrar sin cambios", () => {
    const parsed = parseImport(exportJson("ceuta", places), "sitios.json");
    if (!("items" in parsed)) throw new Error(parsed.error);
    expect(parsed.items).toHaveLength(places.length);
    expect(planImport(parsed.items, places, center).filter((r) => r.action !== "same")).toEqual([]);
  });

  it("lo exportado en CSV vuelve a entrar sin cambios", () => {
    const parsed = parseImport(exportCsv(places), "sitios.csv");
    if (!("items" in parsed)) throw new Error(parsed.error);
    expect(planImport(parsed.items, places, center).filter((r) => r.action !== "same")).toEqual([]);
  });

  it("acepta una lista suelta y solo manda lo que cambia", () => {
    const parsed = parseImport(JSON.stringify([{ slug: fixed.slug, summary: "Otro resumen" }]), "x.json");
    if (!("items" in parsed)) throw new Error(parsed.error);
    const [row] = planImport(parsed.items, places, center);
    expect(row.action).toBe("update");
    expect(row.fields).toEqual(["summary"]);
    expect(row.item).toEqual({ slug: fixed.slug, summary: "Otro resumen" });
  });

  it("marca nuevos, duplicados y errores", () => {
    const plan = planImport(
      [
        { kind: "fixed", name: "Mirador nuevo de prueba", summary: "Uno", location: here },
        { slug: fixed.slug, status: "raro" as never },
        { slug: "mirador-nuevo-de-prueba", name: "Repetido" },
        { slug: "lejos", kind: "fixed", name: "Lejos", location: { lat: 40.4, lng: -3.7 } },
        { slug: "evento-sin-fechas", kind: "event", name: "Evento sin fechas", location: here },
      ],
      places,
      center,
    );
    expect(plan.map((r) => r.action)).toEqual(["new", "error", "error", "error", "error"]);
    expect(plan[0].slug).toBe("mirador-nuevo-de-prueba");
    expect(plan.slice(1).map((r) => r.error)).toEqual(["bad_status", "duplicate", "too_far_from_city", "event_dates_required"]);
  });

  it("rechaza archivos vacíos, ilegibles o enormes", () => {
    expect(parseImport("", "a.json")).toEqual({ error: "empty_file" });
    expect(parseImport("{no", "a.json")).toEqual({ error: "unreadable" });
    const many = JSON.stringify(Array.from({ length: MAX_ROWS + 1 }, (_, i) => ({ slug: `s-${i}` })));
    expect(parseImport(many, "a.json")).toEqual({ error: "too_many_rows" });
  });

  it("las plantillas se pueden leer tal cual", () => {
    const json = parseImport(templateJson("ceuta", { name: "Nombre" }), "plantilla.json");
    expect("items" in json && json.items.length).toBeGreaterThan(0);
    const csv = parseImport(templateCsv(), "plantilla.csv");
    expect("items" in csv && csv.items.length).toBeGreaterThan(0);
  });
});
