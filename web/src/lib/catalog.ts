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
  cacheLife("minutes");
  if (isDemo) return ceuta;
  try {
    return await loadFromSupabase(city);
  } catch (err) {
    console.error("[catalog] Supabase no responde, uso el catálogo de ejemplo", err);
    return ceuta;
  }
}

async function loadFromSupabase(citySlug: string): Promise<Catalog> {
  const sb = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } });
  const { data, error } = await sb.rpc("city_catalog", { p_city: citySlug });
  if (error) throw error;
  return data as Catalog;
}

export function placeBySlug(catalog: Catalog, slug: string): Place | undefined {
  return catalog.places.find((p) => p.slug === slug);
}
