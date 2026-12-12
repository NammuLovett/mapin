import { isDemo } from "./env";
import { getSupabaseBrowser } from "./supabase-browser";

export type MagicLinkResult =
  | { ok: true; keptStamps: boolean }
  | { ok: false; reason: "rate_limit" | "error" };

/**
 * Cuenta real sin romper la sesión anónima:
 *  - Si este móvil ya tiene una sesión anónima (tiene sellos), se le añade el correo con
 *    updateUser: es el MISMO usuario, así que conserva sellos, nivel y consentimientos.
 *    Supabase manda un correo de confirmación; al abrirlo, la cuenta queda fija.
 *  - Si no hay sesión (móvil nuevo) o ese correo ya tiene cuenta, enlace mágico normal
 *    (signInWithOtp). Los sellos anónimos de otro móvil no se fusionan todavía.
 */
export async function requestMagicLink(email: string, next = "/mapa"): Promise<MagicLinkResult> {
  if (isDemo) return { ok: true, keptStamps: true };
  const sb = await getSupabaseBrowser();
  const redirect = `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
  const { data } = await sb.auth.getSession();

  if (data.session?.user.is_anonymous) {
    const { error } = await sb.auth.updateUser({ email }, { emailRedirectTo: redirect });
    if (!error) return { ok: true, keptStamps: true };
    if (error.status === 429) return { ok: false, reason: "rate_limit" };
    if (error.code !== "email_exists") {
      console.error("[auth] updateUser", error);
      return { ok: false, reason: "error" };
    }
    // El correo ya tiene cuenta: se entra en ella (los sellos de esta sesión anónima no se fusionan aún).
  }

  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: redirect, shouldCreateUser: true },
  });
  if (error) {
    if (error.status === 429) return { ok: false, reason: "rate_limit" };
    console.error("[auth] signInWithOtp", error);
    return { ok: false, reason: "error" };
  }
  return { ok: true, keptStamps: false };
}
