import { rejectionText, type CheckInRejection, type CheckInRequest } from "../checkin-rules";
import { getSupabaseBrowser } from "../supabase-browser";
import type { CheckIn, Visit } from "../types";
import type { CheckInOutcome, PassportStore } from "./types";

/**
 * Cartilla en Supabase. El primer check-in crea una sesión anónima
 * ("Sin cuenta: tu cartilla se guarda en este móvil"); más adelante el usuario
 * puede vincular email o Google sin perder sus sellos.
 */
export function createSupabaseStore(): PassportStore {
  async function ensureSession() {
    const sb = await getSupabaseBrowser();
    const { data } = await sb.auth.getSession();
    if (data.session) return data.session;
    const { data: anon, error } = await sb.auth.signInAnonymously();
    if (error) throw error;
    return anon.session;
  }

  return {
    async load() {
      const sb = await getSupabaseBrowser();
      const { data: s } = await sb.auth.getSession();
      if (!s.session) return { checkIns: [], visits: [] };
      const [ci, vi] = await Promise.all([
        sb.from("my_check_ins").select("place, method, at"),
        sb.from("my_visits").select("place, at"),
      ]);
      if (ci.error) throw ci.error;
      if (vi.error) throw vi.error;
      return { checkIns: (ci.data ?? []) as CheckIn[], visits: (vi.data ?? []) as Visit[] };
    },
    async checkIn(req: CheckInRequest): Promise<CheckInOutcome> {
      try {
        await ensureSession();
        const sb = await getSupabaseBrowser();
        const { data, error } = await sb.rpc("check_in", {
          p_place: req.place,
          p_method: req.method,
          p_token: req.token ?? null,
          p_lat: req.position?.lat ?? null,
          p_lng: req.position?.lng ?? null,
        });
        if (error) throw error;
        const r = data as {
          ok: boolean;
          reason?: string;
          distance?: number;
          already_had?: boolean;
          at?: string;
          visit_added?: boolean;
          visited_today?: boolean;
          visits?: number;
        };
        if (!r.ok) {
          const known = r.reason && r.reason in rejectionText;
          return { ok: false, reason: known ? (r.reason as CheckInRejection) : "error", distance: r.distance };
        }
        return {
          ok: true,
          alreadyHad: !!r.already_had,
          visitAdded: !!r.visit_added,
          visitedToday: !!r.visited_today,
          visits: r.visits ?? 0,
          checkIn: { place: req.place, method: req.method, at: r.at ?? new Date().toISOString() },
        };
      } catch (err) {
        console.error("[check_in]", err);
        return { ok: false, reason: "error" };
      }
    },
  };
}
