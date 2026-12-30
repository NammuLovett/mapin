import "server-only";
import { cacheLife } from "next/cache";
import { CEUTA_AEMET_COAST, fetchAemetCoast, type CoastNow } from "./coast";
import { CEUTA_AEMET_BEACH, fetchAemetBeach, type SeaNow } from "./sea";

/** Predicción de la playa de referencia, cacheada una hora (como el tiempo). Sin clave: null. */
export async function getSea(code: string = CEUTA_AEMET_BEACH): Promise<SeaNow | null> {
  "use cache";
  cacheLife("hours");
  const key = process.env.AEMET_API_KEY;
  if (!key) return null;
  try {
    return await fetchAemetBeach(code, key);
  } catch (err) {
    console.error("[sea] AEMET playas no responde", err);
    return null;
  }
}

/** Predicción costera de AEMET para las aguas de Ceuta (estado de la mar y mar de fondo). */
export async function getCoast(costa: string = CEUTA_AEMET_COAST): Promise<CoastNow | null> {
  "use cache";
  cacheLife("hours");
  const key = process.env.AEMET_API_KEY;
  if (!key) return null;
  try {
    return await fetchAemetCoast(costa, key);
  } catch (err) {
    console.error("[coast] AEMET costera no responde", err);
    return null;
  }
}
