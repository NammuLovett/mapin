import type { WeatherNow } from "./weather";
import type { SeaNow } from "./sea";
import type { CoastNow } from "./coast";

const SAMPLE_SEA: SeaNow = { beach: "La Ribera - El Chorrillo", wavesAm: "debil", wavesPm: "moderado", waterTemp: 17, uvMax: 3, source: "AEMET" };
const SAMPLE_COAST: CoastNow = { zone: "Área de Algeciras-Ceuta", text: "", seaState: "marejadilla", swell: null, swellWest: { min: 1, max: 2 }, source: "AEMET" };

/** Ejemplos para enseñar en una reunión cómo cambia la pantalla (?ejemplo=lluvia o ?ejemplo=temporal). Siempre rotulados como ejemplo. */
export type ScreenExample = "lluvia" | "temporal";
export const EXAMPLES: Record<ScreenExample, { weather: WeatherNow; sea: SeaNow; coast: CoastNow }> = {
  lluvia: {
    weather: { rainProbability: 85, maxTemp: 15, sky: "Cubierto con lluvia", wind: "levante", windSpeed: 25, source: "AEMET" },
    sea: { ...SAMPLE_SEA, wavesAm: "moderado", wavesPm: "moderado", uvMax: 1 },
    coast: { ...SAMPLE_COAST, seaState: "marejada", swell: { min: 1, max: 1 }, swellWest: null },
  },
  temporal: {
    weather: { rainProbability: 30, maxTemp: 16, sky: "Nuboso", wind: "levante", windSpeed: 50, source: "AEMET" },
    sea: { ...SAMPLE_SEA, wavesAm: "fuerte", wavesPm: "fuerte", uvMax: 2 },
    coast: { ...SAMPLE_COAST, seaState: "fuerte marejada", swell: { min: 2, max: 3 } },
  },
};

export const parseScreenExample = (v: string | string[] | undefined): ScreenExample | null =>
  v === "lluvia" || v === "temporal" ? v : null;
