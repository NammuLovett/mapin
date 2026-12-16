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
  nav: { label: "Principal", map: "Mapa", stamps: "Mis sellos", account: "Cuenta", home: "Mapin, ir a la portada", skip: "Saltar al contenido", lang: "English", langLabel: "Cambiar a inglés" },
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
    likesLead: "Marca lo tuyo y te lo pondremos primero. Se guarda en este dispositivo y, si tienes cuenta, también en ella.",
    groups: { monumentos: "Monumentos", museos: "Museos", playas: "Playas", vistas: "Vistas y naturaleza", sabores: "Sabores", eventos: "Eventos" },
    howtoTitle: "Cómo se consigue un sello",
    howto: ["Elige un sitio en el mapa o en la lista.", "Ve hasta allí y pulsa «¡Estoy aquí!»: el móvil comprueba que estás en el sitio.", "Completa los sitios de un barrio para subir de nivel."],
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
    howToStamp: "Para sellarlo: pulsa «¡Estoy aquí!» cuando estés allí.",
    fullCard: "Ver ficha completa",
    demo: "Modo demo: datos de ejemplo guardados en este dispositivo.",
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
    denied: "Actívala en los ajustes del navegador: sin ubicación no podemos darte el sello.",
    youAreAt: (d: string) => `Estás a ${d}.`,
    directions: "Cómo llegar",
  },
  rejection: {
    unknown_place: "Este sitio no está en el mapa.",
    not_live: "Este evento no está en marcha ahora.",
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
  account: {
    title: "Mi cuenta",
    lead: "Tu perfil, tus preferencias de datos y tus derechos, en un sitio.",
    stateTitle: "Dónde se guardan tus sellos",
    stateNone: "Aún no tienes sellos ni cuenta. Consigue tu primer sello y se guardará en este dispositivo.",
    stateAnonymous: "Sin correo: tus sellos se guardan solo en este dispositivo. Si lo pierdes, los pierdes.",
    stateEmail: (email: string) => `Cuenta con correo: ${email}. Tus sellos te siguen a cualquier móvil.`,
    stateDemo: "Modo demo: todo se guarda en este navegador.",
    addEmail: "Guardar mis sellos con mi correo",
    signOut: "Cerrar sesión",
    signedOut: "Has cerrado sesión en este dispositivo.",
    profileTitle: "Tu perfil",
    nameLabel: "Cómo quieres que te llamemos (opcional)",
    nameHint: "Solo lo ves tú. Hasta 40 letras.",
    save: "Guardar",
    saving: "Guardando…",
    saved: "Guardado.",
    error: "No se ha podido guardar. Prueba otra vez.",
    needsSession: "Consigue tu primer sello o entra con tu correo para poder guardar.",
    helpTitle: "Ayuda a tu ciudad (opcional)",
    helpLead:
      "Si lo activas, usamos tus visitas de forma anónima, sumadas a las de mucha más gente, para hacer estadísticas de turismo que compartimos con el ayuntamiento y la oficina de turismo. Así saben qué sitios gustan, en qué épocas y qué zonas cuidar.",
    helpPoints: [
      "Nunca saben quién eres.",
      "Solo cifras de grupos de 10 personas o más.",
      "Lo quitas cuando quieras.",
    ],
    moreInfo: "Más información",
    moreInfoItems: [
      "Qué usamos: los sitios que sellas (con el mes y la franja del día, sin horas exactas), tus gustos y, si nos lo dices, de dónde vienes y tu edad.",
      "Quién recibe las estadísticas: ayuntamientos, oficinas de turismo y otras instituciones públicas. Mapin puede cobrarles por preparar estos informes; así la app sigue siendo gratis para ti.",
      "Lo que nunca reciben: tu nombre, tu correo ni nada que permita reconocerte.",
      "Si lo quitas, dejas de contar desde ese momento y se borran tu origen y tu edad.",
    ],
    helpToggle: "Ayudar con estadísticas anónimas",
    on: "Activado",
    off: "Desactivado",
    statsTitle: "Sobre ti, para las estadísticas",
    statsLead: "Todo opcional. Solo se guarda mientras lo de arriba esté activado.",
    statsOff: "Activa «Ayuda a tu ciudad» para poder rellenar esto.",
    visitorLabel: "¿Qué haces en la ciudad?",
    visitorTypes: { resident: "Vivo aquí", temporary: "Estudio o trabajo aquí una temporada", visitor: "Estoy de visita" },
    countryLabel: "¿De dónde vienes?",
    otherCountry: "Otro país",
    regionLabel: "¿De qué comunidad?",
    ageLabel: "Edad",
    noAnswer: "Prefiero no decirlo",
    dataTitle: "Tus datos",
    dataLead: "Puedes ver todo lo que Mapin guarda de ti y llevártelo.",
    download: "Descargar mis datos",
    downloading: "Preparando…",
    downloadError: "No se han podido descargar. Prueba otra vez.",
    privacyLink: "Leer la política de privacidad",
    deleteTitle: "Borrar mi cuenta",
    deleteText: "Se borran tus sellos, tu progreso, tus gustos y tus preferencias. No se puede deshacer.",
    deleteConfirm: "Escribe BORRAR para confirmar",
    deleteConfirmWord: "BORRAR",
    deleteButton: "Borrar mi cuenta y mis datos",
    deleted: "Tu cuenta y tus datos se han borrado.",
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
  nav: { label: "Main", map: "Map", stamps: "My stamps", account: "Account", home: "Mapin, go to the home page", skip: "Skip to content", lang: "Español", langLabel: "Switch to Spanish" },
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
    likesLead: "Pick yours and we'll put it first. It's saved on this device and, if you have an account, in it too.",
    groups: { monumentos: "Monuments", museos: "Museums", playas: "Beaches", vistas: "Views and nature", sabores: "Flavours", eventos: "Events" },
    howtoTitle: "How to get a stamp",
    howto: ["Pick a place on the map or in the list.", "Go there and tap “I'm here!”: your phone checks you're at the place.", "Stamp every place in a neighbourhood to level up."],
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
    howToStamp: "To stamp it: tap “I'm here!” when you're there.",
    fullCard: "See full details",
    demo: "Demo mode: sample data saved on this device.",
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
    denied: "Turn it on in your browser settings: without your location we can't give you the stamp.",
    youAreAt: (d) => `You're ${d} away.`,
    directions: "Directions",
  },
  rejection: {
    unknown_place: "This place isn't on the map.",
    not_live: "This event isn't on right now.",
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
  account: {
    title: "My account",
    lead: "Your profile, your data choices and your rights, in one place.",
    stateTitle: "Where your stamps are kept",
    stateNone: "No stamps or account yet. Get your first stamp and it will be saved on this device.",
    stateAnonymous: "No email: your stamps are saved only on this device. Lose it and you lose them.",
    stateEmail: (email) => `Account with email: ${email}. Your stamps follow you to any phone.`,
    stateDemo: "Demo mode: everything is saved in this browser.",
    addEmail: "Save my stamps with my email",
    signOut: "Sign out",
    signedOut: "You've signed out on this device.",
    profileTitle: "Your profile",
    nameLabel: "What should we call you? (optional)",
    nameHint: "Only you see it. Up to 40 characters.",
    save: "Save",
    saving: "Saving…",
    saved: "Saved.",
    error: "Couldn't save. Please try again.",
    needsSession: "Get your first stamp or sign in with your email to save.",
    helpTitle: "Help your city (optional)",
    helpLead:
      "If you turn this on, we use your visits anonymously, added to those of many other people, to make tourism statistics that we share with the city council and tourist office. That way they know which places people like, in which seasons, and which areas need care.",
    helpPoints: [
      "They never know who you are.",
      "Only figures for groups of 10 people or more.",
      "Turn it off whenever you like.",
    ],
    moreInfo: "More information",
    moreInfoItems: [
      "What we use: the places you stamp (with the month and time of day, never exact times), what you like and, if you tell us, where you're from and your age.",
      "Who gets the statistics: city councils, tourist offices and other public bodies. Mapin may charge them for preparing these reports; that's how the app stays free for you.",
      "What they never get: your name, your email or anything that could identify you.",
      "If you turn it off, you stop counting from that moment and your origin and age are deleted.",
    ],
    helpToggle: "Help with anonymous statistics",
    on: "On",
    off: "Off",
    statsTitle: "About you, for the statistics",
    statsLead: "All optional. Only kept while the setting above is on.",
    statsOff: "Turn on “Help your city” to fill this in.",
    visitorLabel: "What brings you to the city?",
    visitorTypes: { resident: "I live here", temporary: "I'm studying or working here for a while", visitor: "I'm visiting" },
    countryLabel: "Where are you from?",
    otherCountry: "Another country",
    regionLabel: "Which region of Spain?",
    ageLabel: "Age",
    noAnswer: "I'd rather not say",
    dataTitle: "Your data",
    dataLead: "You can see everything Mapin keeps about you and take it with you.",
    download: "Download my data",
    downloading: "Preparing…",
    downloadError: "Couldn't download. Please try again.",
    privacyLink: "Read the privacy policy",
    deleteTitle: "Delete my account",
    deleteText: "Your stamps, progress, likes and preferences are deleted. This can't be undone.",
    deleteConfirm: "Type DELETE to confirm",
    deleteConfirmWord: "DELETE",
    deleteButton: "Delete my account and my data",
    deleted: "Your account and your data have been deleted.",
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
