import { afterEach, describe, expect, it, vi } from "vitest";
import { readFile } from "node:fs/promises";
import jsQR from "jsqr";
import sharp from "sharp";
import { aemetCache, MAX_AGE_MS, needsRetry, resolveFeed, usable } from "@/lib/aemet-data";
import { EXAMPLES, parseScreenExample } from "@/lib/now-demo";
import { parseAemetDaily, type WeatherNow } from "@/lib/weather";
import { parseAemetBeach, type SeaNow } from "@/lib/sea";
import { parseAemetCoast, type CoastNow } from "@/lib/coast";
import { nowTips, stormWarning, canRecommendBeach, hasStormInputs } from "@/lib/now";
import { ceuta } from "@/data/ceuta";
import { screenText } from "@/i18n/screen";
import { getWeather } from "@/lib/get-weather";
import { getSea, getCoast } from "@/lib/get-sea";

vi.mock("server-only", () => ({}));
const { cacheLife } = vi.hoisted(() => ({ cacheLife: vi.fn() }));
vi.mock("next/cache", () => ({ cacheLife }));

const now = new Date("2026-12-31T12:00:00+01:00");
const fetchedAt = new Date(now.getTime() - 10 * 60_000).toISOString();
const w: WeatherNow = { rainProbability: 15, sky: null, maxTemp: 21, wind: "poniente", windSpeed: 20, fetchedAt, source: "AEMET" };
const sea: SeaNow = { beach: "La Ribera", wavesAm: "debil", wavesPm: "moderado", waterTemp: 18, uvMax: 3, fetchedAt, source: "AEMET" };
const coast: CoastNow = { zone: "Ceuta", text: "Fuerte marejada", seaState: "fuerte marejada", swell: null, fetchedAt, source: "AEMET" };

describe("producción: aislamiento y actualidad", () => {
  it.each([0, 1, 2, 3, 4, 5, 6, 7])("conserva los datos reales en la combinación de fallos %i", mask => {
    const weather = mask & 1 ? null : w;
    const beach = mask & 2 ? null : sea;
    const strait = mask & 4 ? null : coast;
    expect(usable(resolveFeed(weather, null, now))).toBe(weather);
    expect(usable(resolveFeed(beach, null, now))).toBe(beach);
    expect(usable(resolveFeed(strait, null, now))).toBe(strait);
    expect(stormWarning(weather, beach, strait)).toBe(!(mask & 4));
    expect(hasStormInputs(weather, beach, strait)).toBe(mask === 0);
  });
  it("una caída conserva la última observación solo para visualizarla; al recuperar vuelve a ser utilizable", () => {
    const failed = resolveFeed(null, coast, now);
    expect(failed).toEqual({ data: coast, status: "stale" });
    expect(needsRetry(failed)).toBe(true);
    expect(stormWarning(null, null, usable(failed))).toBe(false);
    const recovered = { ...coast, seaState: "rizada" as const, fetchedAt: now.toISOString() };
    expect(resolveFeed(recovered, coast, now)).toEqual({ data: recovered, status: "fresh" });
    expect(needsRetry(resolveFeed(recovered, coast, now))).toBe(false);
  });
  it("marca la edad límite, cambio de día de Ceuta y fecha de predicción anterior", () => {
    const old = { ...w, fetchedAt: new Date(now.getTime() - MAX_AGE_MS).toISOString() };
    expect(resolveFeed(old, null, now).status).toBe("stale");
    expect(resolveFeed({ ...w, forecastDay: "2026-12-30" }, null, now).status).toBe("stale");
    expect(resolveFeed({ ...w, fetchedAt: "2026-12-31T22:55:00Z" }, null, new Date("2026-12-31T23:05:00Z")).status).toBe("stale");
    expect(resolveFeed(w, null, null).status).toBe("checking");
    expect(usable(resolveFeed(w, null, null))).toBeNull();
  });
  it("no presenta 0 % de lluvia cuando falta el campo", () => {
    expect(parseAemetDaily([{ prediccion: { dia: [{}] } }])).toBeNull();
    expect(parseAemetDaily([{ prediccion: { dia: [{ temperatura: { maxima: 20 }, probPrecipitacion: [{ value: "" }] }] } }])?.rainProbability).toBeNull();
    expect(parseAemetDaily([{ prediccion: { dia: [{ probPrecipitacion: [{ value: "0" }] }] } }])?.rainProbability).toBe(0);
    expect(parseAemetBeach([{ prediccion: { dia: [{ uvMax: { valor1: 0 } }] } }])?.uvMax).toBe(0);
    expect(parseAemetCoast([{ nombre: "Área de Algeciras-Ceuta", texto: "Sin datos" }])).toBeNull();
  });
  it("sin datos solo propone agenda y sitios del día; no sugiere playa por viento sin oleaje", () => {
    const tips = nowTips({ places: ceuta.places, weather: null, sea: null, now });
    expect(tips.every(x => x.reason === "today" || x.reason === "event")).toBe(true);
    expect(canRecommendBeach(w, null, null)).toBe(false);
    expect(canRecommendBeach(w, { ...sea, wavesPm: null }, null)).toBe(false);
    expect(canRecommendBeach(w, sea, coast)).toBe(false);
    expect(canRecommendBeach(w, sea, null)).toBe(true);
    expect(nowTips({ places: ceuta.places, weather: w, sea, coast, now }).some(x => x.reason === "wind")).toBe(false);
  });
});

describe("demostración explícita, avisos y traducciones", () => {
  it("admite solo lluvia y temporal como parámetros de ejemplo", () => {
    for (const invalid of [undefined, "", "otro", ["lluvia"], ["temporal", "lluvia"]]) expect(parseScreenExample(invalid)).toBeNull();
    expect(parseScreenExample("lluvia")).toBe("lluvia");
    expect(parseScreenExample("temporal")).toBe("temporal");
    expect(stormWarning(EXAMPLES.lluvia.weather, EXAMPLES.lluvia.sea, EXAMPLES.lluvia.coast)).toBe(false);
    expect(stormWarning(EXAMPLES.temporal.weather, EXAMPLES.temporal.sea, EXAMPLES.temporal.coast)).toBe(true);
  });
  it("las dos traducciones indican ausencia, antigüedad y ejemplo; no anuncian cancelaciones", () => {
    for (const t of Object.values(screenText)) {
      for (const text of [t.noWeather, t.noSea, t.noCoast, t.unavailable, t.demoLabel, t.sample, t.boatsUncertain, t.oldData("31/12 11:50"), t.checking("31/12 11:50")]) expect(text).toBeTruthy();
      expect(t.oldData("31/12 11:50")).toContain("31/12 11:50");
      expect(t.storm + t.boatsLead).not.toMatch(/cancel/i);
    }
  });
  it("decodifica el QR real del repositorio y no lleva parámetros de demo", async () => {
    const image = await readFile(new URL("../public/img/qr-mapa.svg", import.meta.url));
    const { data, info } = await sharp(image, { density: 576 }).resize(330, 330, { kernel: "nearest" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const result = jsQR(new Uint8ClampedArray(data), info.width, info.height);
    expect(result?.data).toBe("https://mapin-sigma.vercel.app/mapa");
  });
});

describe("obtención independiente y recuperación", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    cacheLife.mockClear();
  });
  it("sin clave no llama a AEMET y no cachea un fallo durante una hora", async () => {
    vi.stubEnv("AEMET_API_KEY", "");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect(await Promise.all([getWeather("51001"), getSea(), getCoast()])).toEqual([null, null, null]);
    expect(fetch).not.toHaveBeenCalled();
    expect(cacheLife).toHaveBeenCalledTimes(3);
    expect(cacheLife).toHaveBeenCalledWith(aemetCache.failure);
  });
  it("falla tiempo, conserva playa y costa y se recupera en la siguiente llamada", async () => {
    vi.stubEnv("AEMET_API_KEY", "fake-test-key");
    const payloads: Record<string, unknown> = {
      playa: [{ nombre: "Ribera", prediccion: { dia: [{ tAgua: { valor1: 19 } }] } }],
      costa: [{ nombre: "Área de Algeciras-Ceuta", texto: "Fuerte marejada." }],
      diaria: [{ prediccion: { dia: [{ temperatura: { maxima: 17 } }] } }],
    };
    let failed = true;
    const fetch = vi.fn(async (url: string, config?: RequestInit) => {
      const feed = Object.keys(payloads).find(key => url.includes(key))!;
      if (url.startsWith("https://opendata.aemet.es")) {
        expect((config?.headers as Record<string, string>).api_key).toBe("fake-test-key");
        return feed === "diaria" && failed ? new Response("", { status: 503 }) : Response.json({ datos: "https://data.test/" + feed });
      }
      expect(config?.headers).toBeUndefined();
      // AEMET original usa ISO-8859-15; esta fixture solo usa caracteres ASCII.
      return Response.json(payloads[feed]);
    });
    vi.stubGlobal("fetch", fetch);
    const [weather, beach, strait] = await Promise.all([getWeather("51001"), getSea(), getCoast()]);
    expect(weather).toBeNull();
    expect(beach?.waterTemp).toBe(19);
    expect(strait?.seaState).toBe("fuerte marejada");
    expect(cacheLife).toHaveBeenCalledWith(aemetCache.failure);
    expect(cacheLife).toHaveBeenCalledWith(aemetCache.success);
    failed = false;
    expect(await getWeather("51001")).toMatchObject({ maxTemp: 17, fetchedAt: expect.any(String), rainProbability: null });
    expect(fetch).toHaveBeenCalledTimes(7);
  });
  it("un fallo de red, JSON inválido o respuesta HTTP del segundo paso no bloquean los otros datos", async () => {
    vi.stubEnv("AEMET_API_KEY", "fake-test-key");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(Response.json({ datos: "https://data.test/playa" }))
      .mockResolvedValueOnce(new Response("", { status: 502 }))
      .mockResolvedValueOnce(Response.json({ datos: "https://data.test/costa" }))
      .mockResolvedValueOnce(new Response("not JSON")));
    expect(await getWeather("51001")).toBeNull();
    expect(await getSea()).toBeNull();
    expect(await getCoast()).toBeNull();
    expect(cacheLife).toHaveBeenCalledTimes(3);
  });
});
