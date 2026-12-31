import "server-only";
import { cacheLife } from "next/cache";
import { aemetCache } from "./aemet-data";
import { fetchAemetDaily, type WeatherNow } from "./weather";

/**
 * Previsión del día cacheada una hora por municipio: todos los usuarios comparten
 * la misma petición a AEMET (límite: 40 por minuto). Sin clave devuelve null y
 * las recomendaciones se ordenan solo por cercanía.
 */
export async function getWeather(municipio: string): Promise<WeatherNow | null> {
  "use cache";
  const key = process.env.AEMET_API_KEY;
  if (!key) { cacheLife(aemetCache.failure); return null; }
  try {
    const data = await fetchAemetDaily(municipio, key);
    cacheLife(data ? aemetCache.success : aemetCache.failure);
    return data;
  } catch (err) {
    console.error("[weather] AEMET no responde", err);
    cacheLife(aemetCache.failure);
    return null;
  }
}
