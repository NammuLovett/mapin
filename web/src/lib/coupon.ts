/**
 * QR del cupón del cliente. Cambia cada 10 s y va firmado con una clave que solo tiene el cliente
 * (y el servidor). La tienda lo escanea desde su mini web y el servidor lo comprueba (`shop_scan`):
 *  - una captura caduca en unos 20 s;
 *  - sin la clave no se puede fabricar el QR de otra persona.
 *
 * Formato: M1.<clave pública>.<sitio>.<franja>.<firma>
 * Firma: los 16 primeros caracteres hex de HMAC-SHA256(secreto, "<clave>|<sitio>|<franja>").
 */

export const SLOT_SECONDS = 10;
/** Franjas anteriores que se aceptan al escanear (el QR enseñado justo antes de cambiar). */
export const SLOT_GRACE = 2;

export const slotOf = (now: Date) => Math.floor(now.getTime() / 1000 / SLOT_SECONDS);

export interface CouponKey {
  /** Identificador público del cliente para los cupones (no es su id de usuario). */
  key: string;
  /** Secreto en hex. Solo vive en el móvil del cliente y en el servidor. */
  secret: string;
}

const hexToBytes = (hex: string) => new Uint8Array(hex.match(/.{2}/g)?.map((b) => parseInt(b, 16)) ?? []);
const bytesToHex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

export async function sign(secretHex: string, message: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", hexToBytes(secretHex), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(message));
  return bytesToHex(sig).slice(0, 16);
}

export async function couponPayload(c: CouponKey, place: string, slot: number): Promise<string> {
  return `M1.${c.key}.${place}.${slot}.${await sign(c.secret, `${c.key}|${place}|${slot}`)}`;
}

export interface ParsedCoupon {
  key: string;
  place: string;
  slot: number;
  sig: string;
}

export function parseCoupon(text: string): ParsedCoupon | null {
  const m = /^M1\.([0-9a-f-]{8,64})\.([a-z0-9-]{1,80})\.(\d{1,12})\.([0-9a-f]{16})$/.exec(text.trim());
  return m ? { key: m[1], place: m[2], slot: Number(m[3]), sig: m[4] } : null;
}

export type CouponCheck = { ok: true; coupon: ParsedCoupon } | { ok: false; reason: "bad_qr" | "wrong_shop" | "expired" | "bad_signature" };

/** Misma comprobación que hace el servidor. En la web la usa solo el modo demo. */
export async function checkCoupon(text: string, place: string, secretFor: (key: string) => string | null, now: Date): Promise<CouponCheck> {
  const c = parseCoupon(text);
  if (!c) return { ok: false, reason: "bad_qr" };
  if (c.place !== place) return { ok: false, reason: "wrong_shop" };
  const s = slotOf(now);
  if (c.slot > s + 1 || c.slot < s - SLOT_GRACE) return { ok: false, reason: "expired" };
  const secret = secretFor(c.key);
  if (!secret || (await sign(secret, `${c.key}|${c.place}|${c.slot}`)) !== c.sig) return { ok: false, reason: "bad_signature" };
  return { ok: true, coupon: c };
}

/** «12,50» o «12.5» → 1250 céntimos. Entre 0,01 € y 5.000 €; si no, null. */
export function parseEuros(input: string): number | null {
  const t = input.trim().replace(/\s|€/g, "").replace(",", ".");
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(t)) return null;
  const cents = Math.round(Number(t) * 100);
  return cents >= 1 && cents <= 500_000 ? cents : null;
}

export const formatEuros = (cents: number, lang: "es" | "en") =>
  new Intl.NumberFormat(lang === "en" ? "en-IE" : "es-ES", { style: "currency", currency: "EUR" }).format(cents / 100);

/**
 * Modo demo (sin Supabase): el secreto se deduce de la clave para que la mini web de la tienda pueda
 * comprobar el QR sin servidor. Solo sirve para enseñar el flujo; en producción el secreto es aleatorio.
 */
export const demoSecretFor = (key: string) => {
  let h = 2166136261;
  let out = "";
  for (let i = 0; i < 32; i++) {
    for (const ch of `${key}:${i}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    out += (h & 0xff).toString(16).padStart(2, "0");
  }
  return out;
};
