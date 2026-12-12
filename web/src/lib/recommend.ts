import { distanceMeters } from "./geo";
import type { Place } from "./types";
import type { WeatherNow } from "./weather";

export interface Pick {
  place: Place;
  reason: string;
  distance: number | null;
}

export interface PickTexts {
  event: string;
  rain: string;
  heat: string;
  wind: (wind: string) => string;
}

export const PICK_TEXTS_ES: PickTexts = {
  event: "Hoy hay evento aquí.",
  rain: "Hoy llueve: plan a cubierto.",
  heat: "Hace calor: plan a la sombra.",
  wind: (w) => `Con ${w}, esta es la playa buena.`,
};

/**
 * Elige 2 o 3 sitios para "ahora mismo" entre los que aún no has visitado.
 * El tiempo no se enseña: solo cambia el orden.
 */
export function pickForNow(opts: {
  places: Place[];
  visited: Set<string>;
  weather: WeatherNow | null;
  position: { lat: number; lng: number } | null;
  /** Sin `now` no se proponen eventos (no se sabe si están en curso). */
  now?: Date;
  limit?: number;
  /** Frases del motivo, en el idioma de la app. */
  texts?: PickTexts;
}): Pick[] {
  const { places, visited, weather, position, now, limit = 3, texts = PICK_TEXTS_ES } = opts;
  const badWeather = !!weather && (weather.rainProbability >= 50 || (weather.maxTemp ?? 0) >= 32);

  const scored = places
    .filter((p) => p.status === "published" && p.location && !visited.has(p.slug))
    .filter((p) => p.kind !== "event" || (now !== undefined && isLive(p, now)))
    .map((place) => {
      const distance = position && place.location ? distanceMeters(position, place.location) : null;
      let score = 0;
      let reason = place.summary;

      if (distance !== null) score -= distance / 500; // −1 punto cada 500 m
      if (place.kind === "event") {
        score += 3;
        reason = texts.event;
      }
      if (weather) {
        if (badWeather && place.indoor) {
          score += 2;
          reason = weather.rainProbability >= 50 ? texts.rain : texts.heat;
        } else if (badWeather && !place.indoor) {
          score -= 2;
        } else if (!badWeather && !place.indoor) {
          score += 1;
        }
        if (place.bestWithWind && weather.wind) {
          if (place.bestWithWind === weather.wind) {
            score += 2;
            reason = texts.wind(weather.wind);
          } else {
            score -= 3;
          }
        }
      }
      return { place, reason, distance, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map(({ place, reason, distance }) => ({ place, reason, distance }));
}

export function isLive(p: Place, now: Date): boolean {
  if (!p.startsAt || !p.endsAt) return false;
  const t = now.getTime();
  return Date.parse(p.startsAt) <= t && t <= Date.parse(p.endsAt);
}
