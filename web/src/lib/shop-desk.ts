import { checkCoupon, demoSecretFor } from "./coupon";
import { isDemo } from "./env";
import { ceutaDay } from "./shops";
import { getSupabaseBrowser } from "./supabase-browser";
import type { Place, ShopUseKind } from "./types";

/**
 * Mini web de la tienda (/tienda#t=<token>). El token sale del QR de acceso que Mapin da a cada tienda
 * (`create_shop_access` en Supabase). Con él, la tienda escanea el QR del cliente y ve sus canjes.
 * Modo demo: el token es `demo-<sitio>` y los canjes se guardan solo en ese navegador.
 */

export interface DeskUse {
  at: string;
  kind: ShopUseKind;
  amountCents: number;
}

export type DeskRejection =
  | "bad_token"
  | "bad_qr"
  | "wrong_shop"
  | "expired"
  | "bad_signature"
  | "not_stamped"
  | "already_used"
  | "bad_amount"
  | "error";

export type ScanOutcome = { ok: true; use: DeskUse } | { ok: false; reason: DeskRejection };

export interface ShopDesk {
  /** Slug del comercio del token, o null si el token no vale. */
  place(): Promise<string | null>;
  scan(payload: string, amountCents: number): Promise<ScanOutcome>;
  history(): Promise<DeskUse[]>;
}

const DEMO_PREFIX = "demo-";

export function createShopDesk(token: string, shops: Place[]): ShopDesk {
  return isDemo ? demoDesk(token, shops) : supabaseDesk(token);
}

function supabaseDesk(token: string): ShopDesk {
  return {
    async place() {
      const sb = await getSupabaseBrowser();
      const { data, error } = await sb.rpc("shop_desk_place", { p_token: token });
      if (error) throw error;
      return (data as string | null) ?? null;
    },
    async scan(payload, amountCents) {
      try {
        const sb = await getSupabaseBrowser();
        const { data, error } = await sb.rpc("shop_scan", { p_token: token, p_payload: payload, p_amount_cents: amountCents });
        if (error) throw error;
        const r = data as { ok: boolean; reason?: DeskRejection; kind?: ShopUseKind; at?: string };
        if (!r.ok || !r.kind) return { ok: false, reason: r.reason ?? "error" };
        return { ok: true, use: { at: r.at ?? new Date().toISOString(), kind: r.kind, amountCents } };
      } catch (e) {
        console.error("[tienda]", e);
        return { ok: false, reason: "error" };
      }
    },
    async history() {
      const sb = await getSupabaseBrowser();
      const { data, error } = await sb.rpc("shop_desk_history", { p_token: token });
      if (error) throw error;
      return (data ?? []) as DeskUse[];
    },
  };
}

function demoDesk(token: string, shops: Place[]): ShopDesk {
  const slug = token.startsWith(DEMO_PREFIX) ? token.slice(DEMO_PREFIX.length) : "";
  const shop = shops.find((p) => p.slug === slug && p.kind === "shop" && p.shop);
  const KEY = `mapin:tienda:${slug}`;
  type Row = DeskUse & { customer: string };
  const read = (): Row[] => {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Row[];
    } catch {
      return [];
    }
  };
  return {
    async place() {
      return shop ? shop.slug : null;
    },
    async scan(payload, amountCents) {
      if (!shop?.shop) return { ok: false, reason: "bad_token" };
      if (!(amountCents >= 1 && amountCents <= 500_000)) return { ok: false, reason: "bad_amount" };
      const now = new Date();
      const c = await checkCoupon(payload, shop.slug, demoSecretFor, now);
      if (!c.ok) return { ok: false, reason: c.reason };
      // En demo no se puede saber si el cliente selló (vive en otro móvil): se da por hecho.
      const rows = read();
      const mine = rows.filter((r) => r.customer === c.coupon.key);
      if (mine.some((r) => ceutaDay(new Date(r.at)) === ceutaDay(now))) return { ok: false, reason: "already_used" };
      const kind: ShopUseKind | null =
        shop.shop.perk && !mine.some((r) => r.kind === "perk") ? "perk" : shop.shop.purchases ? "purchase" : null;
      if (!kind) return { ok: false, reason: "already_used" };
      const use: Row = { at: now.toISOString(), kind, amountCents, customer: c.coupon.key };
      localStorage.setItem(KEY, JSON.stringify([use, ...rows]));
      return { ok: true, use: { at: use.at, kind, amountCents } };
    },
    async history() {
      return read().map(({ at, kind, amountCents }) => ({ at, kind, amountCents }));
    },
  };
}

/** Resumen por día y por mes (hora de Ceuta), del más reciente al más antiguo. */
export function summarize(uses: DeskUse[]) {
  const group = (keyOf: (d: Date) => string) => {
    const m = new Map<string, { key: string; count: number; perks: number; totalCents: number }>();
    for (const u of uses) {
      const k = keyOf(new Date(u.at));
      const g = m.get(k) ?? { key: k, count: 0, perks: 0, totalCents: 0 };
      g.count++;
      if (u.kind === "perk") g.perks++;
      g.totalCents += u.amountCents;
      m.set(k, g);
    }
    return [...m.values()].sort((a, b) => b.key.localeCompare(a.key));
  };
  return { days: group(ceutaDay), months: group((d) => ceutaDay(d).slice(0, 7)) };
}
