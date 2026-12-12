import { distanceMeters } from "./geo";
import { isLive } from "./recommend";
import type { CheckInMethod, Place } from "./types";

export interface CheckInRequest {
  place: string;
  method: CheckInMethod;
  token?: string;
  position?: { lat: number; lng: number };
}

export type CheckInRejection = "unknown_place" | "not_live" | "bad_token" | "no_position" | "too_far" | "method_not_allowed";

export type Validation = { ok: true; distance: number | null } | { ok: false; reason: CheckInRejection; distance?: number };

/**
 * Reglas antipicaresca del check-in. La función SQL `mapin.check_in` aplica las mismas
 * en el servidor; esta versión sirve para el modo demo y para dar feedback inmediato.
 *  - QR: el token del cartel tiene que coincidir.
 *  - GPS: hay que estar dentro del radio del lugar (con margen).
 *  - Honor: solo para costumbres ("tómate un té moruno"), que no tienen ubicación.
 *  - Eventos: solo mientras están en curso.
 */
export function validateCheckIn(
  place: Place | undefined,
  req: CheckInRequest,
  validToken: (place: Place, token: string) => boolean,
  now = new Date(),
): Validation {
  if (!place || place.status !== "published") return { ok: false, reason: "unknown_place" };
  if (place.kind === "event" && !isLive(place, now)) return { ok: false, reason: "not_live" };

  switch (req.method) {
    case "qr":
      if (!req.token || !validToken(place, req.token)) return { ok: false, reason: "bad_token" };
      return { ok: true, distance: null };
    case "gps": {
      if (!place.location) return { ok: false, reason: "method_not_allowed" };
      if (!req.position) return { ok: false, reason: "no_position" };
      const d = distanceMeters(req.position, place.location);
      return d <= place.checkInRadius ? { ok: true, distance: d } : { ok: false, reason: "too_far", distance: d };
    }
    case "honor":
      return place.kind === "custom" ? { ok: true, distance: null } : { ok: false, reason: "method_not_allowed" };
  }
}

export const rejectionText: Record<CheckInRejection, string> = {
  unknown_place: "Este sitio no está en el mapa.",
  not_live: "Este evento no está en marcha ahora.",
  bad_token: "Este QR no es válido. Busca el cartel oficial de Mapin.",
  no_position: "Necesitamos tu ubicación para darte el sello.",
  too_far: "Aún estás lejos. Acércate un poco más.",
  method_not_allowed: "Este sello se consigue de otra forma.",
};
