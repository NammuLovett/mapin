import type { CheckInRejection, CheckInRequest } from "../checkin-rules";
import type { ShopUseRejection } from "../shops";
import type { CheckIn, ShopUse, ShopUseKind } from "../types";

export type CheckInOutcome =
  | { ok: true; checkIn: CheckIn; alreadyHad: boolean }
  | { ok: false; reason: CheckInRejection | "error"; distance?: number };

/** Dónde vive la cartilla del usuario: el navegador (demo) o Supabase. */
export interface PassportStore {
  load(): Promise<CheckIn[]>;
  checkIn(req: CheckInRequest): Promise<CheckInOutcome>;
  /** Ventajas canjeadas y compras confirmadas en comercios. */
  loadShopUses(): Promise<ShopUse[]>;
  /** Lo pulsa el personal de la tienda en el móvil del cliente, estando allí. */
  confirmShopUse(req: ShopUseRequest): Promise<ShopUseOutcome>;
}

export interface ShopUseRequest {
  place: string;
  kind: ShopUseKind;
  position: { lat: number; lng: number } | null;
}

export type ShopUseOutcome =
  | { ok: true; use: ShopUse }
  | { ok: false; reason: ShopUseRejection | "error"; distance?: number };
