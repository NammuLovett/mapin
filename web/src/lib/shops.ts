import { distanceMeters } from "./geo";
import type { Campaign, Catalog, CheckIn, Place, ShopUse, ShopUseKind } from "./types";

/**
 * Comercio local: ventajas y compras confirmadas por el personal.
 *
 * Reglas (las mismas en la función SQL `use_shop`):
 *  - Solo en comercios (kind "shop") con el sello de la tienda ya conseguido por GPS.
 *  - Hay que estar en la tienda al pulsar (mismo radio que el sello): una captura o el botón pulsado
 *    desde casa no valen.
 *  - Ventaja ("perk"): una vez por persona y comercio.
 *  - Compra ("purchase"): una al día por persona y comercio. Canjear la ventaja cuenta también como compra.
 */

export type ShopUseRejection = "not_shop" | "not_stamped" | "no_position" | "too_far" | "already_used" | "not_offered";

/** Ventana del código vivo, en segundos. */
export const CODE_WINDOW_S = 10;

const ALPHABET = "ACDEFHJKMNPRTUVWXY34679"; // sin 0/O, 1/I/L, 2/Z, 5/S, 8/B: se leen bien en voz alta

/**
 * Código de 4 letras que cambia cada 10 s. Sale del sello del usuario, del comercio y de la hora,
 * así que una captura de pantalla se nota enseguida: el código no coincide con el de ahora y el reloj se para.
 * No es un secreto criptográfico: lo que impide el fraude es que el canje se hace una sola vez y estando allí.
 */
export function liveCode(seed: string, now: Date): string {
  const slot = Math.floor(now.getTime() / 1000 / CODE_WINDOW_S);
  let h = 2166136261;
  for (const ch of `${seed}|${slot}`) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  let out = "";
  for (let i = 0; i < 4; i++) {
    out += ALPHABET[h % ALPHABET.length];
    h = Math.imul(h ^ (h >>> 13), 2654435761) >>> 0;
  }
  return out;
}

/** Fecha local de Ceuta (AAAA-MM-DD) para contar una compra al día. */
export function ceutaDay(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(d);
}

export function validateShopUse(
  place: Place | undefined,
  kind: ShopUseKind,
  ctx: { checkIns: CheckIn[]; uses: ShopUse[]; position: { lat: number; lng: number } | null; now?: Date },
): { ok: true } | { ok: false; reason: ShopUseRejection; distance?: number } {
  const now = ctx.now ?? new Date();
  if (!place || place.kind !== "shop" || !place.shop || !place.location) return { ok: false, reason: "not_shop" };
  if (kind === "perk" && !place.shop.perk) return { ok: false, reason: "not_offered" };
  if (kind === "purchase" && !place.shop.purchases) return { ok: false, reason: "not_offered" };
  if (!ctx.checkIns.some((c) => c.place === place.slug)) return { ok: false, reason: "not_stamped" };
  if (!ctx.position) return { ok: false, reason: "no_position" };
  const d = distanceMeters(ctx.position, place.location);
  if (d > place.checkInRadius) return { ok: false, reason: "too_far", distance: d };
  const mine = ctx.uses.filter((u) => u.place === place.slug);
  if (kind === "perk" && mine.some((u) => u.kind === "perk")) return { ok: false, reason: "already_used" };
  if (kind === "purchase" && mine.some((u) => ceutaDay(new Date(u.at)) === ceutaDay(now)))
    return { ok: false, reason: "already_used" };
  return { ok: true };
}

/** Qué botón toca enseñar en la tienda: primero la ventaja; después, si la tienda lo usa, «Confirmar compra». */
export function nextShopAction(place: Place, uses: ShopUse[], now: Date): ShopUseKind | null {
  if (!place.shop) return null;
  const mine = uses.filter((u) => u.place === place.slug);
  if (place.shop.perk && !mine.some((u) => u.kind === "perk")) return "perk";
  if (place.shop.purchases && !mine.some((u) => ceutaDay(new Date(u.at)) === ceutaDay(now))) return "purchase";
  return null;
}

export function isCampaignLive(c: Campaign, now: Date): boolean {
  const t = now.getTime();
  return t >= Date.parse(c.startsAt) && t <= Date.parse(c.endsAt);
}

/** Comercios distintos con compra confirmada dentro de la campaña (canjear la ventaja también cuenta). */
export function campaignProgress(c: Campaign, catalog: Catalog, uses: ShopUse[]) {
  const from = Date.parse(c.startsAt);
  const to = Date.parse(c.endsAt);
  const shops = new Set(
    uses
      .filter((u) => {
        const t = Date.parse(u.at);
        if (t < from || t > to) return false;
        const p = catalog.places.find((x) => x.slug === u.place);
        return !!p && p.kind === "shop" && (c.rubros.length === 0 || p.categories.some((k) => c.rubros.includes(k)));
      })
      .map((u) => u.place),
  );
  return { done: Math.min(shops.size, c.distinctShops), total: c.distinctShops, complete: shops.size >= c.distinctShops };
}
