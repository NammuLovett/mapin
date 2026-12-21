import { distanceMeters } from "./geo";
import { isLive } from "./recommend";
import type { Catalog, CheckIn, CheckInMethod, Place, Visit } from "./types";

export interface CheckInRequest {
  place: string;
  method: CheckInMethod;
  token?: string;
  position?: { lat: number; lng: number };
}

export type CheckInRejection = 
  | "unknown_place"
  | "not_live"
  | "no_position"
  | "too_far"
  | "method_not_allowed"
  | "too_many"
  | "too_fast";

export type Validation = { ok: true; distance: number | null } | { ok: false; reason: CheckInRejection; distance?: number };

/**
 * Reglas antipicaresca del check-in. La función SQL `mapin.check_in` aplica las mismas
 * en el servidor; esta versión sirve para el modo demo y para dar feedback inmediato.
 *  - QR: ya no sella (decisión del 13-12-2026: una foto del cartel permitía sellar desde casa).
 *  - GPS: hay que estar dentro del radio del lugar (con margen).
 *  - Honor: solo para costumbres ("tómate un té moruno"), que no tienen ubicación.
 *  - Eventos: solo mientras están en curso.
 */
export function validateCheckIn(
  place: Place | undefined,
  req: CheckInRequest,
  now = new Date(),
): Validation {
  if (!place || place.status !== "published") return { ok: false, reason: "unknown_place" };
  if (place.kind === "event" && !isLive(place, now)) return { ok: false, reason: "not_live" };

  switch (req.method) {
    case "qr":
      return { ok: false, reason: "method_not_allowed" };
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

/** Tope de sellos y visitas: nadie recorre más que esto andando. Mismos números en check_in_pace() (SQL). */
export const MAX_PER_HOUR = 15;
export const MAX_PER_DAY = 40;
/** Velocidad máxima creíble entre dos sellos por GPS, en km/h. */
export const MAX_SPEED_KMH = 120;

/**
 * Ritmo de sellado: null si es normal. Solo se mira cuando se va a apuntar algo nuevo.
 * A la distancia entre los dos sitios se le descuentan los dos radios (margen del GPS).
 */
export function checkPace(
  place: Place,
  history: { checkIns: CheckIn[]; visits: Visit[] },
  catalog: Pick<Catalog, "places">,
  now = new Date(),
): "too_many" | "too_fast" | null {
  // El primer sello de un sitio fijo está en las dos listas con la misma hora: cuenta una vez.
  const events = new Map<string, { place: string; at: number; gps: boolean }>();
  for (const v of history.visits) events.set(`${v.place}|${v.at}`, { place: v.place, at: Date.parse(v.at), gps: true });
  for (const c of history.checkIns) events.set(`${c.place}|${c.at}`, { place: c.place, at: Date.parse(c.at), gps: c.method === "gps" });
  const all = [...events.values()];
  const since = (ms: number) => all.filter((e) => e.at > now.getTime() - ms).length;
  if (since(3_600_000) >= MAX_PER_HOUR || since(86_400_000) >= MAX_PER_DAY) return "too_many";

  if (!place.location) return null;
  const last = all
    .filter((e) => e.gps)
    .sort((a, b) => b.at - a.at)
    .map((e) => ({ at: e.at, place: catalog.places.find((p) => p.slug === e.place) }))
    .find((e) => e.place?.location);
  if (!last?.place?.location) return null;
  const gap = distanceMeters(last.place.location, place.location) - last.place.checkInRadius - place.checkInRadius;
  const seconds = (now.getTime() - last.at) / 1000;
  return gap > (seconds * MAX_SPEED_KMH) / 3.6 ? "too_fast" : null;
}

export const rejectionText: Record<CheckInRejection, string> = {
  unknown_place: "Este sitio no está en el mapa.",
  not_live: "Este evento no está en marcha ahora.",
  no_position: "Necesitamos tu ubicación para darte el sello.",
  too_far: "Aún estás lejos. Acércate un poco más.",
  method_not_allowed: "Este sello se consigue de otra forma.",
  too_many: "Llevas muchos sellos seguidos. Descansa un rato y sigue luego.",
  too_fast: "Acabas de sellar en un sitio muy lejos de aquí. Prueba dentro de unos minutos.",
};
