import type { CheckInRejection, CheckInRequest } from "../checkin-rules";
import type { CouponKey } from "../coupon";
import type { ShopUseRejection } from "../shops";
import type { CheckIn, ShopUse, ShopUseKind, Visit } from "../types";

export type CheckInOutcome =
  | {
      ok: true;
      checkIn: CheckIn;
      alreadyHad: boolean;
      /** Se apuntó una visita nueva (primer sello o vuelta a un sitio ya sellado). */
      visitAdded: boolean;
      /** El sitio ya estaba sellado y hoy ya había una visita apuntada. */
      visitedToday: boolean;
      /** Visitas totales a este sitio (0 si el sitio no lleva contador). */
      visits: number;
    }
  | { ok: false; reason: CheckInRejection | "error"; distance?: number };

export interface Passport {
  checkIns: CheckIn[];
  visits: Visit[];
}

/** Dónde vive la cartilla del usuario: el navegador (demo) o Supabase. */
export interface PassportStore {
  load(): Promise<Passport>;
  checkIn(req: CheckInRequest): Promise<CheckInOutcome>;
  /** Ventajas canjeadas y compras confirmadas en comercios. */
  loadShopUses(): Promise<ShopUse[]>;
  /** Clave del cliente para firmar el QR del cupón. */
  couponKey(): Promise<CouponKey | null>;
  /** Lo pulsa el personal de la tienda en el móvil del cliente, estando allí. */
  confirmShopUse(req: ShopUseRequest): Promise<ShopUseOutcome>;
}

export interface ShopUseRequest {
  place: string;
  kind: ShopUseKind;
  position: { lat: number; lng: number } | null;
  /** PIN de la tienda, tecleado por el personal. */
  pin: string;
  /** Importe de la compra en céntimos. Obligatorio. */
  amountCents: number;
}

export type ShopUseOutcome =
  | { ok: true; use: ShopUse }
  | { ok: false; reason: ShopUseRejection | "error"; distance?: number; /** PIN: intentos que quedan. */ left?: number };
