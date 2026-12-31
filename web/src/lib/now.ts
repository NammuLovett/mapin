import { CITY_TZ, thisWeek, type AgendaItem } from "./agenda";
import { inGroup } from "./categories";
import { isLive } from "./recommend";
import { roughCoast, type CoastNow } from "./coast";
import { worstSea, type SeaNow } from "./sea";
import type { Place } from "./types";
import type { WeatherNow } from "./weather";

/**
 * «Ahora en Ceuta»: la misma lógica para la tarjeta del mapa y para la pantalla de la tele.
 * Es igual para todo el mundo (no mira sellos ni gustos de nadie): tiempo, mar, eventos y
 * una o dos propuestas con el criterio local («con poniente, La Ribera»; «si llueve, museo»).
 */

/** Por qué se propone un sitio. El texto sale del diccionario de cada pantalla. */
export type TipReason =
  | "event" // hay un evento en marcha
  | "rain" // llueve: plan a cubierto
  | "heat" // mucho calor: plan a la sombra
  | "wind" // la playa buena con el viento de hoy
  | "rough-sea" // mar fuerte: mejor mirarlo desde un mirador
  | "today"; // propuesta del día (sin condiciones especiales)

export interface NowTip {
  place: Place;
  reason: TipReason;
}

const RAIN = 50;
const HEAT = 32;

/** Día del año en Ceuta: la propuesta del día cambia cada día y es la misma en todas las pantallas. */
export function dayIndex(now: Date): number {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: CITY_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  return Math.floor(Date.parse(`${ymd}T00:00:00Z`) / 86_400_000);
}

const visible = (p: Place) => p.status === "published" && p.location !== null;
const isBeach = (p: Place) => inGroup(p, "playas");

/** Elige de una lista según el día, para no repetir siempre el mismo sitio. */
const ofTheDay = <T>(xs: T[], now: Date, salt = 0): T | undefined => (xs.length ? xs[(dayIndex(now) + salt) % xs.length] : undefined);

export function nowTips(opts: {
  places: Place[];
  weather: WeatherNow | null;
  sea: SeaNow | null;
  coast?: CoastNow | null;
  now: Date;
  limit?: number;
}): NowTip[] {
  const { places, weather, sea, coast = null, now, limit = 3 } = opts;
  const tips: NowTip[] = [];
  const used = new Set<string>();
  const add = (place: Place | undefined, reason: TipReason) => {
    if (!place || used.has(place.slug) || tips.length >= limit) return;
    used.add(place.slug);
    tips.push({ place, reason });
  };

  const fixed = places.filter((p) => visible(p) && p.kind === "fixed");

  // 1. Un evento en marcha ahora (el que acaba antes primero).
  const live = places
    .filter((p) => visible(p) && p.kind === "event" && isLive(p, now))
    .sort((a, b) => Date.parse(a.endsAt!) - Date.parse(b.endsAt!));
  add(live[0], "event");

  // 2. El tiempo manda.
  const rainy = (weather?.rainProbability ?? 0) >= RAIN;
  const hot = (weather?.maxTemp ?? 0) >= HEAT;
  const indoor = fixed.filter((p) => p.indoor);
  const rough = worstSea(sea) === "fuerte" || roughCoast(coast);
  if (rainy || hot) {
    const museums = indoor.filter((p) => inGroup(p, "museos"));
    add(ofTheDay(museums.length ? museums : indoor, now), rainy ? "rain" : "heat");
  } else if (rough) {
    add(ofTheDay(fixed.filter((p) => !isBeach(p) && inGroup(p, "vistas")), now), "rough-sea");
  } else if (weather?.wind && canRecommendBeach(weather, sea, coast)) {
    add(fixed.find((p) => isBeach(p) && p.bestWithWind === weather.wind), "wind");
  }

  // 3. Relleno: un sitio del día con foto, a cubierto si hace malo, al aire libre si no.
  const outdoorOk = weather?.rainProbability != null && weather.maxTemp != null && !rainy && !hot;
  const pool = fixed.filter((p) => p.photo && !isBeach(p) && (outdoorOk ? !p.indoor : rainy || hot ? p.indoor : true));
  for (let salt = 0; tips.length < limit && salt < pool.length; salt++) add(ofTheDay(pool, now, salt * 7), "today");
  return tips;
}

/** Eventos para «Hoy y esta semana»: en marcha o que empiezan en los próximos 7 días. */
export function nowEvents(places: Place[], now: Date, limit = 5): AgendaItem[] {
  return thisWeek(places, now).slice(0, limit);
}

/**
 * Umbrales del aviso «posible temporal» (criterio de Mapin, no de las navieras):
 *  - viento: 39 km/h o más (Beaufort 6, «moderado fuerte»), en la predicción de AEMET para Ceuta;
 *  - mar de fondo: 2 m o más en las aguas de Algeciras-Ceuta (predicción costera de AEMET);
 *  - estado de la mar: «fuerte marejada» o más en esas aguas;
 *  - oleaje «fuerte» (más de 1,5 m) en la playa de referencia.
 */
export const STRONG_WIND_KMH = 39;
export const BIG_SWELL_M = 2;

/**
 * ¿Avisamos de «posible temporal»? Mar fuerte en la playa de referencia o viento fuerte en la
 * predicción, o «fuerte marejada» o más en el Estrecho (predicción costera).
 * Nunca se dice que un barco se cancela: solo «consulta tu naviera».
 */
export function stormWarning(weather: WeatherNow | null, sea: SeaNow | null, coast: CoastNow | null = null): boolean {
  return (
    worstSea(sea) === "fuerte" ||
    (weather?.windSpeed ?? 0) >= STRONG_WIND_KMH ||
    roughCoast(coast) ||
    (coast?.swell?.max ?? 0) >= BIG_SWELL_M
  );
}

/** Una ausencia parcial tampoco prueba que las condiciones de playa sean favorables. */
export function canRecommendBeach(weather: WeatherNow | null, sea: SeaNow | null, coast: CoastNow | null): boolean {
  return !!weather?.wind && weather.rainProbability !== null && weather.rainProbability < RAIN &&
    weather.windSpeed !== null && !!sea?.wavesAm && !!sea.wavesPm && !stormWarning(weather, sea, coast);
}

/** Si faltan señales básicas, un aviso negativo no equivale a normalidad. */
export function hasStormInputs(weather: WeatherNow | null, sea: SeaNow | null, coast: CoastNow | null): boolean {
  return weather?.windSpeed != null && !!sea?.wavesAm && !!sea.wavesPm && !!coast?.seaState;
}
