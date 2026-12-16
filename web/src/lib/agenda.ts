import { isLive } from "./recommend";
import type { Place } from "./types";

/** Hora de Ceuta: las fechas se enseñan siempre en esta zona, esté donde esté el móvil. */
export const CITY_TZ = "Europe/Madrid";

const DAY = 86_400_000;

export type EventState = "live" | "soon" | "later" | "past";

/** live: se puede sellar ya. soon: empieza en los próximos 7 días. */
export function eventState(p: Place, now: Date): EventState {
  if (!p.startsAt || !p.endsAt) return "past";
  if (isLive(p, now)) return "live";
  const start = Date.parse(p.startsAt);
  if (Date.parse(p.endsAt) < now.getTime()) return "past";
  return start - now.getTime() <= 7 * DAY ? "soon" : "later";
}

export interface AgendaItem {
  place: Place;
  state: Exclude<EventState, "past">;
}

/** Eventos publicados que no han terminado, primero los que están en marcha y luego por fecha de inicio. */
export function agenda(places: Place[], now: Date): AgendaItem[] {
  return places
    .filter((p) => p.kind === "event" && p.status === "published")
    .map((place) => ({ place, state: eventState(place, now) }))
    .filter((x): x is AgendaItem => x.state !== "past")
    .sort((a, b) => {
      const live = Number(b.state === "live") - Number(a.state === "live");
      return live || Date.parse(a.place.startsAt!) - Date.parse(b.place.startsAt!);
    });
}

/** «Esta semana»: en marcha ahora o empieza en los próximos 7 días. */
export function thisWeek(places: Place[], now: Date): AgendaItem[] {
  return agenda(places, now).filter((x) => x.state !== "later");
}

/** Días que dura (según la fecha en Ceuta). */
function ymd(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: CITY_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(iso),
  );
}

/**
 * Fecha corta para la agenda: «sáb 19 dic» o «18 dic – 10 ene».
 * Un evento largo que ya está en marcha se enseña como «hasta el 10 ene».
 */
export function formatEventDates(
  p: Place,
  lang: "es" | "en",
  now: Date,
  untilLabel: (date: string) => string,
): string {
  if (!p.startsAt || !p.endsAt) return "";
  const locale = lang === "es" ? "es-ES" : "en-GB";
  const day = (iso: string, weekday: boolean) =>
    new Intl.DateTimeFormat(locale, {
      timeZone: CITY_TZ,
      weekday: weekday ? "short" : undefined,
      day: "numeric",
      month: "short",
    })
      .format(new Date(iso))
      .replaceAll(".", "")
      .replace(",", "");
  if (ymd(p.startsAt) === ymd(p.endsAt)) return day(p.startsAt, true);
  if (isLive(p, now)) return untilLabel(day(p.endsAt, false));
  return `${day(p.startsAt, false)} – ${day(p.endsAt, false)}`;
}

/** Mes del evento para agrupar la agenda completa: «diciembre de 2026». */
export function monthKey(iso: string, lang: "es" | "en"): string {
  return new Intl.DateTimeFormat(lang === "es" ? "es-ES" : "en-GB", { timeZone: CITY_TZ, month: "long", year: "numeric" }).format(
    new Date(iso),
  );
}
