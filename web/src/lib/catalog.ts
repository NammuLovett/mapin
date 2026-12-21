import "server-only";
import { cacheLife } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { ceuta } from "@/data/ceuta";
import { isDemo, supabaseKey, supabaseUrl } from "./env";
import type { Catalog, Place } from "./types";

/**
 * Catálogo público de la ciudad (lugares, barrios, colecciones, niveles).
 * Es igual para todos los usuarios, así que se cachea y entra en el HTML estático.
 */
export async function getCatalog(city = "ceuta"): Promise<Catalog> {
  "use cache";
  if (isDemo) {
    cacheLife("minutes");
    return ceuta;
  }
  try {
    const catalog = await loadFromSupabase(city);
    cacheLife("minutes");
    lastGood.set(city, catalog);
    return catalog;
  } catch (err) {
    // La copia dura poco: se vuelve a probar a los 30 segundos (por debajo de 5 minutos de `expire`, Next la sacaría del HTML).
    cacheLife({ stale: 30, revalidate: 30, expire: 300 });
    const saved = lastGood.get(city);
    console.error(`[catalog:outdated] No se ha podido leer el catálogo; sirvo ${saved ? "la última copia buena" : "el del código"}`, err);
    return { ...(saved ?? ceuta), outdated: true };
  }
}

/** Último catálogo bien leído por este proceso, por ciudad. */
const lastGood = new Map<string, Catalog>();

async function loadFromSupabase(citySlug: string): Promise<Catalog> {
  const sb = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } });
  const { data, error } = await sb.rpc("city_catalog", { p_city: citySlug });
  if (error) throw error;
  if (!data?.city) throw new Error(`La ciudad «${citySlug}» no está en la base de datos`);
  return data as Catalog;
}

export function placeBySlug(catalog: Catalog, slug: string): Place | undefined {
  return catalog.places.find((p) => p.slug === slug);
}
