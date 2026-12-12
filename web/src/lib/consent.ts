import { policyVersion } from "@/i18n/config";
import { isDemo } from "./env";
import { getSupabaseBrowser } from "./supabase-browser";

/**
 * Consentimiento de análisis de uso (perfilado). Separado del servicio, nunca premarcado,
 * revocable. En Supabase cada cambio queda registrado con la versión del texto aceptado.
 */
export type Purpose = "usage_profile";

const DEMO_KEY = "mapin:consent:v1";
const PENDING_KEY = "mapin:consent:pending";

export async function getConsent(purpose: Purpose): Promise<boolean | null> {
  if (isDemo) {
    const v = JSON.parse(localStorage.getItem(DEMO_KEY) ?? "{}") as Record<string, boolean>;
    return v[purpose] ?? false;
  }
  const sb = await getSupabaseBrowser();
  const { data: s } = await sb.auth.getSession();
  if (!s.session) return null; // sin sesión no hay nada que consultar
  const { data, error } = await sb.from("my_consents").select("granted").eq("purpose", purpose).maybeSingle();
  if (error) throw error;
  return data?.granted ?? false;
}

export async function setConsent(purpose: Purpose, granted: boolean): Promise<"saved" | "no_session"> {
  if (isDemo) {
    const v = JSON.parse(localStorage.getItem(DEMO_KEY) ?? "{}") as Record<string, boolean>;
    localStorage.setItem(DEMO_KEY, JSON.stringify({ ...v, [purpose]: granted }));
    return "saved";
  }
  const sb = await getSupabaseBrowser();
  const { data: s } = await sb.auth.getSession();
  if (!s.session) return "no_session";
  const { error } = await sb.rpc("set_consent", {
    p_purpose: purpose,
    p_granted: granted,
    p_policy_version: policyVersion,
  });
  if (error) throw error;
  return "saved";
}

/** Si el usuario aceptó al pedir el enlace pero aún no tenía sesión, se guarda al volver. */
export function rememberPendingConsent(granted: boolean) {
  if (granted) localStorage.setItem(PENDING_KEY, "1");
  else localStorage.removeItem(PENDING_KEY);
}

export async function applyPendingConsent() {
  if (localStorage.getItem(PENDING_KEY) !== "1") return;
  if ((await setConsent("usage_profile", true)) === "saved") localStorage.removeItem(PENDING_KEY);
}

export async function deleteMyAccount() {
  if (isDemo) {
    for (const k of Object.keys(localStorage)) if (k.startsWith("mapin:")) localStorage.removeItem(k);
    return;
  }
  const sb = await getSupabaseBrowser();
  const { error } = await sb.rpc("delete_my_account");
  if (error) throw error;
  await sb.auth.signOut();
  for (const k of Object.keys(localStorage)) if (k.startsWith("mapin:")) localStorage.removeItem(k);
}
