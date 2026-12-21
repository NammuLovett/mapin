import { isDemo } from "./env";
import { getSupabaseBrowser } from "./supabase-browser";

/**
 * Cuenta y perfil. Los tres datos para estadísticas (tipo de visitante, origen y edad) son opcionales
 * y solo se guardan con el consentimiento de análisis activo: la base de datos los borra si no lo hay
 * (ver supabase/migrations/20261215000000_cuentas_actividad_informes.sql).
 */
export type VisitorType = "resident" | "temporary" | "visitor";
export const VISITOR_TYPES: VisitorType[] = ["resident", "temporary", "visitor"];
export type AgeBand = "14-17" | "18-24" | "25-34" | "35-44" | "45-54" | "55-64" | "65+";
export const AGE_BANDS: AgeBand[] = ["14-17", "18-24", "25-34", "35-44", "45-54", "55-64", "65+"];

/** Países que más se esperan en Ceuta; el resto va como «otro país» (ZZ). Los nombres los pone Intl. */
export const COUNTRIES = ["ES", "MA", "FR", "PT", "IT", "DE", "GB", "NL", "BE", "IE", "PL", "RO", "US", "ZZ"] as const;
/** Comunidades y ciudades autónomas, con su código INE. */
export const SPANISH_REGIONS = {
  "01": "Andalucía", "02": "Aragón", "03": "Asturias", "04": "Illes Balears", "05": "Canarias",
  "06": "Cantabria", "07": "Castilla y León", "08": "Castilla-La Mancha", "09": "Cataluña",
  "10": "Comunitat Valenciana", "11": "Extremadura", "12": "Galicia", "13": "Comunidad de Madrid",
  "14": "Región de Murcia", "15": "Navarra", "16": "País Vasco", "17": "La Rioja", "18": "Ceuta", "19": "Melilla",
} as const;

export type Profile = {
  displayName: string | null;
  visitorType: VisitorType | null;
  homeCountry: string | null;
  homeRegion: string | null;
  ageBand: AgeBand | null;
};
export type Account = { kind: "none" } | { kind: "anonymous" } | { kind: "email"; email: string };

export const emptyProfile: Profile = { displayName: null, visitorType: null, homeCountry: null, homeRegion: null, ageBand: null };

const DEMO_PROFILE = "mapin:perfil";

/** Quita lo que no debe guardarse: región solo en España, nombre recortado. */
export function cleanProfile(p: Profile): Profile {
  const name = p.displayName?.trim().slice(0, 40) || null;
  const homeRegion = p.homeCountry === "ES" && p.homeRegion && p.homeRegion in SPANISH_REGIONS ? p.homeRegion : null;
  return { ...p, displayName: name, homeRegion };
}

/** Sin consentimiento, el perfil para estadísticas se queda vacío (como hace la base de datos). */
export function withoutStats(p: Profile): Profile {
  return { ...p, visitorType: null, homeCountry: null, homeRegion: null, ageBand: null };
}

export async function getAccount(): Promise<Account> {
  if (isDemo) return { kind: "anonymous" };
  const sb = await getSupabaseBrowser();
  const { data } = await sb.auth.getSession();
  const user = data.session?.user;
  if (!user) return { kind: "none" };
  if (user.is_anonymous || !user.email) return { kind: "anonymous" };
  return { kind: "email", email: user.email };
}

export async function getProfile(): Promise<Profile> {
  if (isDemo) {
    try {
      return { ...emptyProfile, ...(JSON.parse(localStorage.getItem(DEMO_PROFILE) ?? "{}") as Partial<Profile>) };
    } catch {
      return emptyProfile;
    }
  }
  const sb = await getSupabaseBrowser();
  const { data: s } = await sb.auth.getSession();
  if (!s.session) return emptyProfile;
  const { data, error } = await sb
    .from("my_profile")
    .select("display_name, visitor_type, home_country, home_region, age_band")
    .maybeSingle();
  if (error) throw error;
  if (!data) return emptyProfile;
  return {
    displayName: data.display_name,
    visitorType: data.visitor_type,
    homeCountry: data.home_country,
    homeRegion: data.home_region,
    ageBand: data.age_band,
  };
}

export async function saveProfile(profile: Profile, consented: boolean): Promise<"saved" | "no_session"> {
  const p = cleanProfile(consented ? profile : withoutStats(profile));
  if (isDemo) {
    localStorage.setItem(DEMO_PROFILE, JSON.stringify(p));
    return "saved";
  }
  const sb = await getSupabaseBrowser();
  const { data: s } = await sb.auth.getSession();
  if (!s.session) return "no_session";
  const { error } = await sb
    .from("profiles")
    .update({
      display_name: p.displayName,
      visitor_type: p.visitorType,
      home_country: p.homeCountry,
      home_region: p.homeRegion,
      age_band: p.ageBand,
    })
    .eq("id", s.session.user.id);
  if (error) throw error;
  return "saved";
}

/** Al retirar el consentimiento en modo demo, se borra igual que en el servidor. */
export function clearDemoStats() {
  if (!isDemo) return;
  void getProfile().then((p) => localStorage.setItem(DEMO_PROFILE, JSON.stringify(withoutStats(p))));
}

/** Todo lo que Mapin guarda de la persona, como JSON (derecho de acceso y portabilidad). */
export async function exportMyData(): Promise<unknown> {
  if (isDemo) {
    const out: Record<string, unknown> = { generated_at: new Date().toISOString(), demo: true };
    for (const k of Object.keys(localStorage)) {
      if (!k.startsWith("mapin:")) continue;
      const v = localStorage.getItem(k);
      try {
        out[k] = JSON.parse(v ?? "null");
      } catch {
        out[k] = v;
      }
    }
    return out;
  }
  const sb = await getSupabaseBrowser();
  const { data, error } = await sb.rpc("export_my_data");
  if (error) throw error;
  return data;
}

export async function signOut() {
  if (isDemo) return;
  const sb = await getSupabaseBrowser();
  await sb.auth.signOut();
}

/** Apunta que empieza una ruta (para saber cuántas se terminan). Sin sesión no apunta nada. */
export async function recordRouteStart(route: string) {
  if (isDemo) return;
  try {
    const sb = await getSupabaseBrowser();
    const { data } = await sb.auth.getSession();
    if (!data.session) return;
    await sb.rpc("start_route", { p_route: route });
  } catch (err) {
    console.error("[start_route]", err);
  }
}

/** Suma una visita a la ficha en un contador sin usuario. Una vez por sitio y sesión del navegador;
 * en el servidor, una por visitante, sitio y día. */
export async function recordPlaceView(place: string) {
  if (isDemo) return;
  const key = `mapin:visto:${place}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    const sb = await getSupabaseBrowser();
    await sb.rpc("count_place_view", { p_place: place });
  } catch {
    /* no es importante */
  }
}
