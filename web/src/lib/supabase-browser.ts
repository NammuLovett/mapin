import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseKey, supabaseUrl } from "./env";

let client: Promise<SupabaseClient> | null = null;

/**
 * Un único cliente de Supabase en el navegador (sesión anónima o con correo).
 * Se carga bajo demanda: la librería pesa ~260 KB y la portada no la necesita.
 */
export function getSupabaseBrowser(): Promise<SupabaseClient> {
  client ??= import("@supabase/ssr").then(({ createBrowserClient }) => createBrowserClient(supabaseUrl, supabaseKey));
  return client;
}
