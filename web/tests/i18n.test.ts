import { describe, expect, it } from "vitest";
import { en } from "@/i18n/en";
import { es } from "@/i18n/es";

const shape = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(shape) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x)])) : typeof v;

describe("diccionarios", () => {
  it("es y en tienen las mismas claves y el mismo número de elementos", () => {
    expect(shape(en)).toEqual(shape(es));
  });
  it("ningún texto vacío", () => {
    const empty: string[] = [];
    const walk = (v: unknown, path: string) => {
      if (typeof v === "string") {
        if (!v.trim()) empty.push(path);
      }
      else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`);
    };
    walk(es, "es");
    walk(en, "en");
    expect(empty).toEqual([]);
  });
});
