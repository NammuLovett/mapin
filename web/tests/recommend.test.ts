import { describe, expect, it } from "vitest";
import { ceuta } from "@/data/ceuta";
import { pickForNow } from "@/lib/recommend";
import { parseAemetDaily, windFromDirection, type WeatherNow } from "@/lib/weather";

const w = (over: Partial<WeatherNow>): WeatherNow => ({
  rainProbability: 0,
  maxTemp: 22,
  sky: null,
  wind: null,
  windSpeed: null,
  source: "AEMET",
  ...over,
});

describe("pickForNow", () => {
  it("con lluvia propone sitios cubiertos primero", () => {
    const picks = pickForNow({ places: ceuta.places, visited: new Set(), weather: w({ rainProbability: 80 }), position: null });
    expect(picks[0].place.indoor).toBe(true);
    expect(picks[0].reason).toMatch(/llueve/);
  });
  it("con levante recomienda la playa buena y no la otra", () => {
    const picks = pickForNow({ places: ceuta.places, visited: new Set(), weather: w({ wind: "levante" }), position: null, limit: 100 });
    const slugs = picks.map((p) => p.place.slug);
    expect(slugs.indexOf("playa-el-chorrillo")).toBeLessThan(slugs.indexOf("playa-la-ribera"));
  });
  it("nunca propone lo ya visitado", () => {
    const visited = new Set(ceuta.places.map((p) => p.slug).slice(0, 10));
    const picks = pickForNow({ places: ceuta.places, visited, weather: null, position: null, limit: 50 });
    expect(picks.some((p) => visited.has(p.place.slug))).toBe(false);
  });
});

describe("AEMET", () => {
  it("traduce la dirección del viento", () => {
    expect(windFromDirection("E")).toBe("levante");
    expect(windFromDirection("O")).toBe("poniente");
    expect(windFromDirection("C")).toBe(null);
  });
  it("lee la predicción diaria", () => {
    const json = [
      {
        prediccion: {
          dia: [
            {
              probPrecipitacion: [{ value: 70, periodo: "00-24" }],
              temperatura: { maxima: 19 },
              estadoCielo: [{ value: "15", periodo: "00-24", descripcion: "Muy nuboso" }],
              viento: [{ direccion: "E", velocidad: 30, periodo: "00-24" }],
            },
          ],
        },
      },
    ];
    expect(parseAemetDaily(json)).toEqual({
      rainProbability: 70,
      maxTemp: 19,
      sky: "Muy nuboso",
      wind: "levante",
      windSpeed: 30,
      source: "AEMET",
    });
  });
});

describe("pickForNow con gustos", () => {
  it("si te gustan los museos, salen primero", () => {
    const picks = pickForNow({ places: ceuta.places, visited: new Set(), weather: null, position: null, likes: ["museos"] });
    expect(picks[0].place.categories).toContain("museo");
  });
});
