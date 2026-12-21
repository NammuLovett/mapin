/**
 * Sin variables de Supabase la app funciona en "modo demo": catálogo de ejemplo
 * y cartilla guardada en el navegador. Así se puede revisar sin montar nada.
 */
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const isDemo = !supabaseUrl || !supabaseKey;
