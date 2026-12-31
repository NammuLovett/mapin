import "server-only";
import { cacheLife } from "next/cache";
import { aemetCache } from "./aemet-data";
import { CEUTA_AEMET_COAST, fetchAemetCoast, type CoastNow } from "./coast";
import { CEUTA_AEMET_BEACH, fetchAemetBeach, type SeaNow } from "./sea";

/** Predicción de la playa de referencia, cacheada una hora (como el tiempo). Sin clave: null. */
export async function getSea(code: string = CEUTA_AEMET_BEACH): Promise<SeaNow | null> {
  "use cache";
  const key = process.env.AEMET_API_KEY;
  if (!key) { cacheLife(aemetCache.failure); return null; }
  try {
    const data = await fetchAemetBeach(code, key);
    cacheLife(data ? aemetCache.success : aemetCache.failure);
    return data;
  } catch (err) {
    console.error("[sea] AEMET playas no responde", err);
    cacheLife(aemetCache.failure);
    return null;
  }
}

/** Predicción costera de AEMET para las aguas de Ceuta (estado de la mar y mar de fondo). */
export async function getCoast(costa: string = CEUTA_AEMET_COAST): Promise<CoastNow | null> {
  "use cache";
  const key = process.env.AEMET_API_KEY;
  if (!key) { cacheLife(aemetCache.failure); return null; }
  try {
    const data = await fetchAemetCoast(costa, key);
    cacheLife(data ? aemetCache.success : aemetCache.failure);
    return data;
  } catch (err) {
    console.error("[coast] AEMET costera no responde", err);
    cacheLife(aemetCache.failure);
    return null;
  }
}
