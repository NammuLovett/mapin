import { describe, expect, it } from "vitest";
import { ceuta } from "@/data/ceuta";
import { parseAemetCoast, roughCoast, seaStateOf, swellOf } from "@/lib/coast";
import { screenEn, screenEs } from "@/i18n/screen";
import { nowEvents, nowTips, stormWarning } from "@/lib/now";
import { parseAemetBeach, seaLevel, worstSea, type SeaNow } from "@/lib/sea";
import type { WeatherNow } from "@/lib/weather";

const w = (over: Partial<WeatherNow> = {}): WeatherNow => ({
  rainProbability: 0,
  maxTemp: 20,
  sky: null,
  wind: null,
  windSpeed: 10,
  source: "AEMET",
  ...over,
});
const sea = (over: Partial<SeaNow> = {}): SeaNow => ({
  beach: "La Ribera - El Chorrillo",
  wavesAm: "debil",
  wavesPm: "debil",
  waterTemp: 17,
  uvMax: 2,
  source: "AEMET",
  ...over,
});
// Un martes de marzo sin eventos en el catálogo.
const MARCH = new Date("2027-03-09T10:00:00+01:00");

describe("estado del mar (AEMET playas)", () => {
  it("entiende las categorías de oleaje de AEMET", () => {
    expect(seaLevel("débil")).toBe("debil");
    expect(seaLevel("Moderado")).toBe("moderado");
    expect(seaLevel("fuerte")).toBe("fuerte");
    expect(seaLevel(undefined)).toBeNull();
  });
  it("lee la predicción de una playa", () => {
    const json = [
      {
        nombre: "La Ribera - El Chorrillo",
        prediccion: {
          dia: [
            {
              oleaje: { descripcion1: "débil", descripcion2: "moderado" },
              tAgua: { valor1: 17 },
              uvMax: { valor1: 3 },
            },
          ],
        },
      },
    ];
    const s = parseAemetBeach(json)!;
    expect(s).toMatchObject({ beach: "La Ribera - El Chorrillo", wavesAm: "debil", wavesPm: "moderado", waterTemp: 17, uvMax: 3 });
    expect(worstSea(s)).toBe("moderado");
  });
  it("si el formato no es el esperado no inventa nada", () => {
    expect(parseAemetBeach({})).toBeNull();
    expect(parseAemetBeach([{ prediccion: { dia: [{}] } }])).toBeNull();
  });
});

describe("nowTips: propuestas de «Ahora en Ceuta»", () => {
  it("con lluvia propone un museo", () => {
    const tips = nowTips({ places: ceuta.places, weather: w({ rainProbability: 80 }), sea: null, now: MARCH });
    expect(tips[0].reason).toBe("rain");
    expect(tips[0].place.indoor).toBe(true);
    expect(tips.every((x) => x.place.indoor)).toBe(true);
  });
  it("con poniente y mar tranquilo propone la playa de poniente", () => {
    const tips = nowTips({ places: ceuta.places, weather: w({ wind: "poniente" }), sea: sea(), now: MARCH });
    expect(tips[0]).toMatchObject({ reason: "wind" });
    expect(tips[0].place.bestWithWind).toBe("poniente");
  });
  it("con mar fuerte no manda a la playa", () => {
    const tips = nowTips({ places: ceuta.places, weather: w({ wind: "poniente" }), sea: sea({ wavesPm: "fuerte" }), now: MARCH });
    expect(tips[0].reason).toBe("rough-sea");
    expect(tips.some((x) => x.place.categories.includes("playa"))).toBe(false);
  });
  it("es la misma propuesta en todas las pantallas el mismo día y cambia otro día", () => {
    const a = nowTips({ places: ceuta.places, weather: w(), sea: null, now: MARCH });
    const b = nowTips({ places: ceuta.places, weather: w(), sea: null, now: new Date("2027-03-09T20:00:00+01:00") });
    const c = nowTips({ places: ceuta.places, weather: w(), sea: null, now: new Date("2027-03-10T10:00:00+01:00") });
    expect(a.map((x) => x.place.slug)).toEqual(b.map((x) => x.place.slug));
    expect(a.map((x) => x.place.slug)).not.toEqual(c.map((x) => x.place.slug));
    expect(new Set(a.map((x) => x.place.slug)).size).toBe(a.length);
  });
  it("si hay un evento en marcha va primero", () => {
    const ev = ceuta.places.find((p) => p.kind === "event" && p.startsAt)!;
    const during = new Date(Date.parse(ev.startsAt!) + 60_000);
    const tips = nowTips({ places: ceuta.places, weather: w(), sea: null, now: during });
    expect(tips[0].reason).toBe("event");
    expect(nowEvents(ceuta.places, during).length).toBeGreaterThan(0);
  });
});

describe("aviso de posible temporal", () => {
  it("solo con mar fuerte o viento fuerte", () => {
    expect(stormWarning(w(), sea())).toBe(false);
    expect(stormWarning(w({ windSpeed: 45 }), sea())).toBe(true);
    expect(stormWarning(w(), sea({ wavesAm: "fuerte" }))).toBe(true);
    expect(stormWarning(null, null)).toBe(false);
  });
  it("nunca dice que un barco se cancela", () => {
    for (const t of [screenEs, screenEn]) expect(`${t.storm} ${t.boatsLead}`).not.toMatch(/cancel/i);
  });
});

describe("textos de la pantalla", () => {
  const keys = (o: object): string[] =>
    Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? keys(v).map((x) => `${k}.${x}`) : [k]));
  it("es y en tienen las mismas claves", () => {
    expect(keys(screenEn).sort()).toEqual(keys(screenEs).sort());
  });
});

describe("predicción costera de AEMET (Estrecho)", () => {
  const text = "W 4 o 5. Marejadilla o marejada. Mar de fondo del W de 1 a 2 metros. Aguaceros.";
  it("saca el estado de la mar más alto y el mar de fondo", () => {
    expect(seaStateOf(text)).toBe("marejada");
    expect(seaStateOf("Rizada aumentando a fuerte marejada")).toBe("fuerte marejada");
    expect(swellOf(text)).toEqual({ min: 1, max: 2 });
    expect(swellOf("Mar de fondo del oeste de 1,5 m")).toEqual({ min: 1.5, max: 1.5 });
    expect(swellOf("Rizada.")).toBeNull();
  });
  it("encuentra la subzona de Ceuta sea cual sea la forma del JSON", () => {
    const json = [{ aviso: { nombre: "Avisos para Andalucía Occidental y Ceuta", texto: "No hay avisos." }, prediccion: { zona: [{ nombre: "Otra", subzona: [{ nombre: "De Punta Carnero a Punta Chullera (área de Algeciras-Ceuta)", texto: text }] }] } }];
    const c = parseAemetCoast(json)!;
    expect(c.zone).not.toMatch(/Avisos/);
    expect(c.swellWest).toBeNull();
    expect(c.zone).toMatch(/Ceuta/);
    expect(c.swell).toEqual({ min: 1, max: 2 });
    expect(parseAemetCoast([{ nombre: "Cádiz", texto: "Rizada" }])).toBeNull();
    const withWest = parseAemetCoast([
      { nombre: "De Punta Camarinal a Punta Carnero", texto: "W 5. Marejada. Mar de fondo del W de 1 a 2 m." },
      { nombre: "De Punta Carnero a Punta Chullera (área de Algeciras-Ceuta)", texto: "Variable 1 a 3. Rizada." },
    ])!;
    expect(withWest.seaState).toBe("rizada");
    expect(withWest.swell).toBeNull();
    expect(withWest.swellWest).toEqual({ min: 1, max: 2 });
  });
  it("avisa de posible temporal con mar de fondo de 2 m o fuerte marejada", () => {
    const base = { zone: "Ceuta", text: "", source: "AEMET" as const };
    expect(stormWarning(w(), sea(), { ...base, seaState: "marejadilla", swell: { min: 1, max: 1 } })).toBe(false);
    expect(stormWarning(w(), sea(), { ...base, seaState: "marejadilla", swell: { min: 1, max: 2 } })).toBe(true);
    expect(roughCoast({ ...base, seaState: "fuerte marejada", swell: null })).toBe(true);
  });
});
