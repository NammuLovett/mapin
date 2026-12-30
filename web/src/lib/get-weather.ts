import "server-only";
import { cacheLife } from "next/cache";
import { fetchAemetDaily, type WeatherNow } from "./weather";

/**
 * Previsión del día cacheada una hora por municipio: todos los usuarios comparten
 * la misma petición a AEMET (límite: 40 por minuto). Sin clave devuelve null y
 * las recomendaciones se ordenan solo por cercanía.
 */
export async function getWeather(municipio: string): Promise<WeatherNow | null> {
  "use cache";
  cacheLife("hours");
  const key = process.env.AEMET_API_KEY;
  if (!key) return null;
  try {
    return await fetchAemetDaily(municipio, key);
  } catch (err) {
    console.error("[weather] AEMET no responde", err);
    return null;
  }
}
