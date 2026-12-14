"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { CheckInRejection } from "@/lib/checkin-rules";
import type { Locale } from "./config";

/**
 * Textos de la app (mapa, sellos, ficha, QR). La app no lleva el idioma en la URL: se recuerda
 * el que eligió la persona en la web (o el del navegador) en localStorage.
 * Los nombres y descripciones de los sitios vienen del catálogo y de momento están en español.
 */
const es = {
  nav: { label: "Principal", map: "Mapa", stamps: "Mis sellos", home: "Mapin, ir a la portada", skip: "Saltar al contenido", demoQr: "Modo demo · QR de prueba", lang: "English", langLabel: "Cambiar a inglés" },
  level: { youAre: "Eres", stamps: "sellos", next: "Siguiente:", stampsSr: "sellos, ver mis sellos" },
  map: {
    title: "Mapa de",
    loading: "Desplegando el mapa…",
    summary: (s: number, t: number, h: number, ht: number) => `${s} de ${t} sellos · ${h} de ${ht} barrios completos`,
    allDone: "¡Tienes Ceuta entera!",
    filter: "Filtrar por barrio",
    all: "Todos",
    categoriesLabel: "Filtrar por tipo de sitio",
    allTypes: "Todo",
    likesTitle: "¿Qué te gusta?",
    likesLead: "Marca lo tuyo y te lo pondremos primero. Se guarda solo en este dispositivo.",
    groups: { monumentos: "Monumentos", museos: "Museos", playas: "Playas", vistas: "Vistas y naturaleza", sabores: "Sabores", eventos: "Eventos" },
    howtoTitle: "Cómo se consigue un sello",
    howto: ["Elige un sitio en el mapa o en la lista.", "Ve hasta allí y escanea su cartel QR, o pulsa «¡Estoy aquí!».", "Completa los sitios de un barrio para subir de nivel."],
    gotIt: "Entendido",
    howtoReopen: "¿Cómo se sella?",
    now: "Ahora mismo",
    start: "Empieza por aquí",
    rain: "lluvia",
    weatherSource: "Tiempo: AEMET",
    stamped: "Sellado",
    toStamp: "Por sellar",
    close: "Cerrar y volver a la lista",
    away: "a",
    howToStamp: "Para sellarlo: escanea su cartel QR o pulsa «¡Estoy aquí!» cuando estés allí.",
    fullCard: "Ver ficha completa",
    demo: "Modo demo: datos de ejemplo guardados en este dispositivo.",
    demoQr: "QR de prueba",
    loadError: "No hemos podido cargar tus sellos.",
    retry: "Reintentar",
    noTiles: "Sin calles en el mapa ahora. Los sitios siguen en la lista.",
    mapOf: "Mapa de",
    groupLabel: (n: number) => `${n} sitios juntos: acercar el mapa`,
  },
  route: {
    title: "Rutas",
    lead: "Paradas en orden y la siguiente siempre a mano.",
    stops: (n: number) => `${n} paradas`,
    walk: (km: string, min: number) => `${km} a pie · unos ${min} min andando`,
    start: "Empezar ruta",
    resume: "Seguir ruta",
    progress: (d: number, t: number) => `${d} de ${t} paradas`,
    exit: "Salir de la ruta",
    next: "Siguiente parada",
    stop: (n: number) => `Parada ${n}`,
    anywhere: "Cuando quieras, en cualquier sitio",
    fromPrev: (d: string, min: number) => `${d} desde la anterior · ${min} min`,
    directions: "Cómo llegar a pie",
    allStops: "Todas las paradas",
    done: "¡Ruta completa!",
    doneLead: "Has sellado todas las paradas. Mira tus sellos o elige otro barrio.",
    estimate: "Distancias aproximadas, en línea recta más un 30 % por las calles.",
    line: "Recorrido de la ruta",
  },
  checkIn: {
    here: "¡Estoy aquí!",
    done: "¡Hecho!",
    checking: "Comprobando…",
    stamped: "Sellado",
    failed: "Algo ha fallado. Prueba otra vez.",
    denied: "Actívala en los ajustes del navegador o escanea el cartel QR del sitio.",
    youAreAt: (d: string) => `Estás a ${d}.`,
    directions: "Cómo llegar",
  },
  rejection: {
    unknown_place: "Este sitio no está en el mapa.",
    not_live: "Este evento no está en marcha ahora.",
    bad_token: "Este QR no es válido. Busca el cartel oficial de Mapin.",
    no_position: "Necesitamos tu ubicación para darte el sello.",
    too_far: "Aún estás lejos. Acércate un poco más.",
    method_not_allowed: "Este sello se consigue de otra forma.",
  } satisfies Record<CheckInRejection, string>,
  celebration: {
    completed: (n: string) => `¡Has completado ${n}!`,
    allStamped: (n: number) => `${n} de ${n} sitios sellados.`,
    newStamp: (s: number, t: number) => `Sello nuevo. Llevas ${s} de ${t}.`,
    of: "de",
    left: (n: number) => `Te faltan ${n} para completar el barrio.`,
    hoodDone: "¡Barrio completo!",
    levelUp: (name: string, unlocks: string) => `¡Subes a ${name}! Desbloqueas: ${unlocks}.`,
    createAccount: "Crea tu cuenta para no perder tus sellos",
    seeStamps: "Ver mis sellos",
    next: (n: string) => `Siguiente: ${n}`,
    keepExploring: "Seguir explorando",
    complete: "Completo",
  },
  stamps: {
    title: "Mis sellos de",
    summary: (h: number, ht: number, s: number, t: number) => `${h} de ${ht} barrios · ${s} de ${t} sellos`,
    youAre: "Eres",
    achieved: "Conseguido",
    whenReach: "Al llegar a",
    hoods: "Barrios",
    hoodsLead: "Sella todos los sitios de un barrio para completarlo.",
    challenges: "Retos",
    challengesLead: "Colecciones temáticas que cruzan la ciudad.",
    complete: "¡Completo!",
    of: (d: number, t: number) => `${d} de ${t}`,
    stamped: "sellado",
    toStamp: "por sellar",
  },
  place: {
    back: "Mapa",
    categories: "Categorías",
    counts: "Cuenta para completar",
    tip: "Consejo local",
    directions: "Abrir en Google Maps",
    howTo: "Cómo llegar",
    photo: "Foto",
    sources: "De dónde sale esta información",
    device: "Sin cuenta: tus sellos se guardan en este dispositivo.",
  },
  qr: {
    stamp: "Sello",
    stamping: "Poniendo tu sello…",
    goMap: "Ir al mapa",
    reading: "Leyendo el sello…",
    demoTitle: "QR de prueba",
    demoLead: "Escanea uno con el móvil (o pulsa el enlace) para simular que estás en el sitio. En producción cada cartel lleva un código secreto distinto.",
  },
  weather: {
    title: "Ahora mismo en",
    wind: "Viento",
    rain: "Lluvia",
    beach: (w: string) => `Con ${w}, la playa buena hoy:`,
    source: "Fuente: AEMET",
    sample: "Datos de ejemplo: falta conectar AEMET. Fuente: AEMET",
  },
  reasons: {
    event: "Hoy hay evento aquí.",
    rain: "Hoy llueve: plan a cubierto.",
    heat: "Hace calor: plan a la sombra.",
    wind: (w: string) => `Con ${w}, esta es la playa buena.`,
    like: (g: "monumentos" | "museos" | "playas" | "vistas" | "sabores" | "eventos") =>
      ({ monumentos: "Te gustan los monumentos.", museos: "Te gustan los museos.", playas: "Te gustan las playas.", vistas: "Te gustan las vistas y la naturaleza.", sabores: "Te gusta probar cosas.", eventos: "Te gustan los planes." })[g],
  },
};

export type AppText = typeof es;

const en: AppText = {
  nav: { label: "Main", map: "Map", stamps: "My stamps", home: "Mapin, go to the home page", skip: "Skip to content", demoQr: "Demo mode · test QR codes", lang: "Español", langLabel: "Switch to Spanish" },
  level: { youAre: "You are", stamps: "stamps", next: "Next:", stampsSr: "stamps, see my stamps" },
  map: {
    title: "Map of",
    loading: "Unfolding the map…",
    summary: (s, t, h, ht) => `${s} of ${t} stamps · ${h} of ${ht} neighbourhoods complete`,
    allDone: "You've completed all of Ceuta!",
    filter: "Filter by neighbourhood",
    all: "All",
    categoriesLabel: "Filter by type of place",
    allTypes: "Everything",
    likesTitle: "What do you like?",
    likesLead: "Pick yours and we'll put it first. It's only saved on this device.",
    groups: { monumentos: "Monuments", museos: "Museums", playas: "Beaches", vistas: "Views and nature", sabores: "Flavours", eventos: "Events" },
    howtoTitle: "How to get a stamp",
    howto: ["Pick a place on the map or in the list.", "Go there and scan its QR sign, or tap “I'm here!”.", "Stamp every place in a neighbourhood to level up."],
    gotIt: "Got it",
    howtoReopen: "How do stamps work?",
    now: "Right now",
    start: "Start here",
    rain: "rain",
    weatherSource: "Weather: AEMET",
    stamped: "Stamped",
    toStamp: "Not yet",
    close: "Close and go back to the list",
    away: "",
    howToStamp: "To stamp it: scan its QR sign or tap “I'm here!” when you're there.",
    fullCard: "See full details",
    demo: "Demo mode: sample data saved on this device.",
    demoQr: "Test QR codes",
    loadError: "We couldn't load your stamps.",
    retry: "Try again",
    noTiles: "No map streets right now. Places are still in the list.",
    mapOf: "Map of",
    groupLabel: (n) => `${n} places together: zoom in`,
  },
  route: {
    title: "Routes",
    lead: "Stops in order, with the next one always at hand.",
    stops: (n) => `${n} stops`,
    walk: (km, min) => `${km} on foot · about ${min} min walking`,
    start: "Start route",
    resume: "Continue route",
    progress: (d, t) => `${d} of ${t} stops`,
    exit: "Leave the route",
    next: "Next stop",
    stop: (n) => `Stop ${n}`,
    anywhere: "Whenever you like, anywhere",
    fromPrev: (d, min) => `${d} from the previous one · ${min} min`,
    directions: "Walking directions",
    allStops: "All stops",
    done: "Route complete!",
    doneLead: "You've stamped every stop. Check your stamps or pick another neighbourhood.",
    estimate: "Approximate distances: straight line plus 30% for the streets.",
    line: "Route path",
  },
  checkIn: {
    here: "I'm here!",
    done: "Done!",
    checking: "Checking…",
    stamped: "Stamped",
    failed: "Something went wrong. Try again.",
    denied: "Turn it on in your browser settings or scan the place's QR sign.",
    youAreAt: (d) => `You're ${d} away.`,
    directions: "Directions",
  },
  rejection: {
    unknown_place: "This place isn't on the map.",
    not_live: "This event isn't on right now.",
    bad_token: "This QR code isn't valid. Look for the official Mapin sign.",
    no_position: "We need your location to give you the stamp.",
    too_far: "You're still far away. Get a bit closer.",
    method_not_allowed: "This stamp is earned another way.",
  },
  celebration: {
    completed: (n) => `You've completed ${n}!`,
    allStamped: (n) => `${n} of ${n} places stamped.`,
    newStamp: (s, t) => `New stamp. You have ${s} of ${t}.`,
    of: "of",
    left: (n) => `${n} more to complete the neighbourhood.`,
    hoodDone: "Neighbourhood complete!",
    levelUp: (name, unlocks) => `You're now ${name}! Unlocked: ${unlocks}.`,
    createAccount: "Create your account so you don't lose your stamps",
    seeStamps: "See my stamps",
    next: (n) => `Next: ${n}`,
    keepExploring: "Keep exploring",
    complete: "Complete",
  },
  stamps: {
    title: "My stamps in",
    summary: (h, ht, s, t) => `${h} of ${ht} neighbourhoods · ${s} of ${t} stamps`,
    youAre: "You are",
    achieved: "Achieved",
    whenReach: "When you reach",
    hoods: "Neighbourhoods",
    hoodsLead: "Stamp every place in a neighbourhood to complete it.",
    challenges: "Challenges",
    challengesLead: "Themed collections across the city.",
    complete: "Complete!",
    of: (d, t) => `${d} of ${t}`,
    stamped: "stamped",
    toStamp: "not yet stamped",
  },
  place: {
    back: "Map",
    categories: "Categories",
    counts: "Counts towards",
    tip: "Local tip",
    directions: "Open in Google Maps",
    howTo: "Getting there",
    photo: "Photo",
    sources: "Where this information comes from",
    device: "No account: your stamps are saved on this device.",
  },
  qr: {
    stamp: "Stamp",
    stamping: "Adding your stamp…",
    goMap: "Go to the map",
    reading: "Reading the stamp…",
    demoTitle: "Test QR codes",
    demoLead: "Scan one with your phone (or tap the link) to pretend you're at the place. In production every sign has its own secret code.",
  },
  weather: {
    title: "Right now in",
    wind: "Wind",
    rain: "Rain",
    beach: (w) => `With the ${w} wind, today's beach:`,
    source: "Source: AEMET",
    sample: "Sample data: AEMET isn't connected yet. Source: AEMET",
  },
  reasons: {
    event: "There's an event here today.",
    rain: "Rain today: an indoor plan.",
    heat: "It's hot: a plan in the shade.",
    wind: (w) => `With the ${w} wind, this is the beach to pick.`,
    like: (g) =>
      ({ monumentos: "You like monuments.", museos: "You like museums.", playas: "You like beaches.", vistas: "You like views and nature.", sabores: "You like trying things.", eventos: "You like things to do." })[g],
  },
};

const texts: Record<Locale, AppText> = { es, en };
const KEY = "mapin:lang";
const listeners = new Set<() => void>();

function readLang(): Locale {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "es" || saved === "en") return saved;
  } catch {
    /* modo privado */
  }
  // Sin elección guardada, español (como sale del servidor): así la pantalla no cambia de idioma al
  // cargar. Quien entra por /en o pulsa el botón queda guardado en inglés.
  return "es";
}

/** Guarda el idioma elegido (lo llama la web pública al entrar en /es o /en). */
export function rememberLang(lang: Locale) {
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    /* modo privado */
  }
  if (typeof document !== "undefined") document.documentElement.lang = lang;
  listeners.forEach((l) => l());
}

export function useAppLang(): [Locale, (l: Locale) => void] {
  const lang = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    readLang,
    () => "es" as Locale,
  );
  const set = useCallback((l: Locale) => rememberLang(l), []);
  return [lang, set];
}

export function useAppText(): AppText {
  return texts[useAppLang()[0]];
}
