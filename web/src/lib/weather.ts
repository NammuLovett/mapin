import { aemetDay, fetchAemetJson, finiteNumber, type AemetStamp } from "./aemet-data";
import type { WindName } from "./types";

/** Resumen del tiempo que usa Mapin. Nunca se muestra como widget: solo filtra recomendaciones. */
export interface WeatherNow extends AemetStamp {
  rainProbability: number | null; // 0-100
  maxTemp: number | null;
  sky: string | null;
  wind: WindName | null;
  windSpeed: number | null; // km/h
  source: "AEMET";
}

const LEVANTE = new Set(["E", "NE", "SE"]);
const PONIENTE = new Set(["O", "W", "NO", "NW", "SO", "SW"]);

export function windFromDirection(dir: string | undefined | null): WindName | null {
  if (!dir) return null;
  const d = dir.toUpperCase();
  if (LEVANTE.has(d)) return "levante";
  if (PONIENTE.has(d)) return "poniente";
  return null;
}

type AemetPeriod = { value?: string | number; periodo?: string; descripcion?: string };
type AemetDay = {
  fecha?: string;
  probPrecipitacion?: AemetPeriod[];
  temperatura?: { maxima?: number };
  estadoCielo?: AemetPeriod[];
  viento?: { direccion?: string; velocidad?: number; periodo?: string }[];
};

/**
 * Convierte la respuesta de `prediccion/especifica/municipio/diaria` de AEMET OpenData
 * en un WeatherNow. Toma el primer día (hoy) y, dentro de él, el valor del día completo
 * ("00-24") si existe, o el primero con dato.
 */
export function parseAemetDaily(json: unknown): WeatherNow | null {
  const day = (json as { prediccion?: { dia?: AemetDay[] } }[])?.[0]?.prediccion?.dia?.[0];
  if (!day) return null;
  const pick = <T extends { periodo?: string }>(xs: T[] | undefined, has: (x: T) => boolean) =>
    xs?.find((x) => x.periodo === "00-24" && has(x)) ?? xs?.find(has);

  const rain = pick(day.probPrecipitacion, (x) => {
    const n = finiteNumber(x.value);
    return n !== null && n >= 0 && n <= 100;
  });
  const sky = pick(day.estadoCielo, (x) => !!x.descripcion);
  const wind = pick(day.viento, (x) => finiteNumber(x.velocidad) !== null || !!x.direccion);

  const weather: WeatherNow = {
    rainProbability: finiteNumber(rain?.value),
    maxTemp: finiteNumber(day.temperatura?.maxima),
    sky: sky?.descripcion ?? null,
    wind: windFromDirection(wind?.direccion),
    windSpeed: finiteNumber(wind?.velocidad),
    source: "AEMET",
    ...(aemetDay(day.fecha) ? { forecastDay: aemetDay(day.fecha) } : {}),
  };
  return weather.rainProbability !== null || weather.maxTemp !== null || weather.sky || weather.wind || weather.windSpeed !== null ? weather : null;
}

/**
 * AEMET OpenData responde en dos pasos: primero un JSON con la URL `datos`, luego los datos
 * (codificados en ISO-8859-15). Se llama desde `getWeather` en el servidor, cacheado,
 * para no pasar de 40 peticiones por minuto.
 */
export async function fetchAemetDaily(municipio: string, apiKey: string): Promise<WeatherNow | null> {
  const base = "https://opendata.aemet.es/opendata/api/prediccion/especifica/municipio/diaria/";
  const weather = parseAemetDaily(await fetchAemetJson(base + municipio, apiKey));
  return weather && { ...weather, fetchedAt: new Date().toISOString() };
}
