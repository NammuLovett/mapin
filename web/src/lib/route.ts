import { distanceMeters } from "./geo";
import type { Collection, Place } from "./types";

/** Las calles no van en línea recta: se alarga la distancia un 30 % para estimar el paseo. */
export const STREET_FACTOR = 1.3;
/** Paso tranquilo de turista: 4,5 km/h. */
export const WALK_M_PER_MIN = 75;

export interface RouteStop {
  place: Place;
  /** Número de parada, desde 1, en el orden de la colección. */
  n: number;
  done: boolean;
  /** Metros a pie (aprox.) desde la parada con sitio anterior. null en la primera y en costumbres. */
  leg: number | null;
}

export interface RouteState {
  collection: Collection;
  stops: RouteStop[];
  /** Primera parada sin sellar, en orden. null si la ruta está completa. */
  next: RouteStop | null;
  done: number;
  total: number;
  /** Metros a pie (aprox.) de toda la ruta, de la primera parada a la última. */
  meters: number;
}

/** Las rutas son las colecciones exprés: una lista de sitios en el orden en que se recorren. */
export function isRoute(c: Collection): boolean {
  return c.kind === "express";
}

export function walkMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  return distanceMeters(a, b) * STREET_FACTOR;
}

export function walkMinutes(meters: number): number {
  return Math.max(1, Math.round(meters / WALK_M_PER_MIN));
}

export function buildRoute(collection: Collection, places: Place[], visited: Set<string>): RouteState {
  const bySlug = new Map(places.map((p) => [p.slug, p]));
  const stops: RouteStop[] = [];
  let prev: { lat: number; lng: number } | null = null;
  let meters = 0;
  for (const slug of collection.places) {
    const place = bySlug.get(slug);
    if (!place) continue;
    let leg: number | null = null;
    if (place.location) {
      if (prev) {
        leg = walkMeters(prev, place.location);
        meters += leg;
      }
      prev = place.location;
    }
    stops.push({ place, n: stops.length + 1, done: visited.has(slug), leg });
  }
  const done = stops.filter((s) => s.done).length;
  return {
    collection,
    stops,
    next: stops.find((s) => !s.done) ?? null,
    done,
    total: stops.length,
    meters,
  };
}

/** Enlace a indicaciones a pie en OpenStreetMap (sin claves ni dependencias). */
export function directionsUrl(to: { lat: number; lng: number }, from?: { lat: number; lng: number } | null): string {
  const f = from ? `${from.lat}%2C${from.lng}` : "";
  return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${f}%3B${to.lat}%2C${to.lng}`;
}
