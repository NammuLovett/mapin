import type { CatalogTranslation } from "@/lib/catalog-i18n";
import type { Collection, Place, Source } from "@/lib/types";

/**
 * Agenda de Ceuta: eventos con fecha. Cada uno está «en marcha» entre startsAt y endsAt (hora de Ceuta)
 * y solo entonces se puede sellar, estando allí por GPS.
 *
 * Programa de Navidad 2026/2027 tal y como lo publicaron El Faro de Ceuta y Ceuta TV el 27-11-2026
 * (consultado el 16-12-2026). Reglas:
 *  - Solo se copian fechas, horas y lugares que vienen en la fuente. Sin hora de fin publicada, el evento
 *    se da por activo hasta las 23:59 de ese día y se enseña solo la hora de inicio.
 *  - Si las fuentes no coinciden en el sitio (charanga del 21), el acto se deja fuera. La música clásica del 22
 *    entró el 21-12-2026, cuando El Pueblo de Ceuta confirmó lo que decía Ceuta TV (plaza de África).
 *  - Coordenadas de categorías y fotos de Wikimedia Commons y de OpenStreetMap (Mapcarta). La plaza
 *    Nelson Mandela es la plaza del Revellín (El Faro de Ceuta), junto al museo.
 */

const SRC = {
  faro: {
    label: "El Faro de Ceuta: guía de la Navidad 2026/2027",
    url: "https://elfarodeceuta.es/actualidad/guia-navidad-ceuta-2026-2027-actos-horas-lugares/",
  },
  ceutatv: {
    label: "Ceuta TV: agenda de Navidad 2026",
    url: "https://www.ceutatv.com/sociedad/agenda-navidad-2026-ceuta-fechas-horarios-todo-que-puedes-perder/20261127101504262266.html",
  },
  alumbrado: {
    label: "Ceuta TV: el alumbrado se inaugura el 20 de noviembre",
    url: "https://www.ceutatv.com/sociedad/alumbrado-navideno-inaugurara-viernes-paseo-revellin/20261117134930261041.html",
  },
  tenors: {
    label: "Teleceuta: The Maravillosos Tenors, 27 de diciembre",
    url: "https://teleceuta.com/the-maravillosos-tenors-actuan-en-el-teatro-auditorio-del-revellin-el-27-de-diciembre/",
  },
  mundoArte: {
    label: "Teleceuta: concierto navideño de Mundo ARTE",
    url: "https://teleceuta.com/mundo-arte-llevara-a-cabo-su-concierto-navideno-el-19-de-diciembre/",
  },
  sanSilvestreFaro: {
    label: "El Faro de Ceuta: siete eventos deportivos en diciembre",
    url: "https://elfarodeceuta.es/deportes/eventos-diciembre-despedir-2026-deporte-ceuta-san-silvestre/",
  },
  sanSilvestreTv: {
    label: "Ceuta TV: agotadas las plazas de la San Silvestre",
    url: "https://www.ceutatv.com/deportes/agotadas-todas-plazas-san-silvestre-caballa/20261208190439263339.html",
  },
  historiaNavidadFaro: {
    label: "El Faro de Ceuta: «La historia de la Navidad» en el Revellín",
    url: "https://elfarodeceuta.es/?p=1487927",
  },
  historiaNavidadCa: {
    label: "Ceuta Actualidad: función de Navidad de la Iglesia «Casa de Alabanza»",
    url: "https://www.ceutaactualidad.com/ceuta/iglesia-dios-casa-alabanza-celebrara-ceuta-funcion-especial-navidad-musica-teatro/20261208175130290819.html",
  },
  bellaTeleceuta: {
    label: "Teleceuta: Bella y Bestia, 9 de enero de 2027",
    url: "https://teleceuta.com/el-musical-bella-y-bestia-se-estrena-en-el-revellin-el-9-de-enero-de-2027/",
  },
  bellaPeriodico: {
    label: "El Periódico de Ceuta: Bella y Bestia llega al Revellín",
    url: "https://www.elperiodicodeceuta.es/bella-y-bestia-llega-al-revellin-el-9-de-enero-de-2027/",
  },
  programaPueblo: {
    label: "El Pueblo de Ceuta: programa de los actos navideños",
    url: "https://www.elpueblodeceuta.es/sec/cultura/programa-actos-navidenos-proximos-dias_1_1202454.html",
  },
  panoramaPeriodico: {
    label: "El Periódico de Ceuta: Panorama desde el puente, 16 de enero",
    url: "https://www.elperiodicodeceuta.es/panorama-desde-el-puente-se-representa-en-ceuta-el-16-de-enero/",
  },
  panoramaTeleceuta: {
    label: "Teleceuta: Panorama desde el puente, 16 de enero",
    url: "https://teleceuta.com/representacion-en-ceuta-de-panorama-desde-el-puente-el-16-de-enero/",
  },
  belenApertura: {
    label: "Ceuta Actualidad: el Belén de la Ciudad abre sus puertas",
    url: "https://www.ceutaactualidad.com/ceuta/belen-ciudad-abre-puertas-palacio-asamblea-imagenes/20261209193841290937.html",
  },
  belenInauguracion: {
    label: "Ceuta Actualidad: el belén institucional, en la planta baja del Palacio Autonómico",
    url: "https://www.ceutaactualidad.com/ceuta/belen-institucional-ceuta-abre-puertas-dar-bienvenida-navidad/20261209112755290835.html",
  },
  legionesPeriodico: {
    label: "El Periódico de Ceuta: festival benéfico Luis Legiones, horarios",
    url: "https://www.elperiodicodeceuta.es/festival-benefico-luis-legiones-renace-ceuta/",
  },
  legionesCeutatv: {
    label: "Ceuta TV: festival solidario de Luis Legiones, 26 y 27 de diciembre",
    url: "https://www.ceutatv.com/sociedad/festival-solidario-luis-legiones-alcanza-4520-euros-aportaciones-espera-alcanzar-15000/20261222104446264812.html",
  },
  miseryPeriodico: {
    label: "El Periódico de Ceuta: Misery, 23 de enero en el Revellín",
    url: "https://www.elperiodicodeceuta.es/misery-llega-al-teatro-auditorio-del-revellin-el-23-de-enero/",
  },
  miseryTeleceuta: {
    label: "Teleceuta: Misery, 23 de enero en el Revellín",
    url: "https://teleceuta.com/el-23-de-enero-se-presenta-misery-en-el-teatro-auditorio-del-revellin/",
  },
  ruta091Ca: {
    label: "Ceuta Actualidad: Ruta 091, horarios, precios y dorsales",
    url: "https://www.ceutaactualidad.com/deportes/ceuta-abre-ano-deportivo-ruta-091-mil-dorsales/20261221121155292045.html",
  },
  ruta091Faro: {
    label: "El Faro de Ceuta: cuarta edición de la Ruta 091, el 24 de enero",
    url: "https://elfarodeceuta.es/actualidad/ruta-091-policia-nacional-celebrara-cuarta-edicion-enero/",
  },
} satisfies Record<string, Source>;

const NAVIDAD = [SRC.faro, SRC.ceutatv];

/** Sitios donde pasan las cosas. */
const V = {
  revellinPaseo: { venue: "Paseo del Revellín", location: { lat: 35.887808, lng: -5.311732 } },
  mandela: { venue: "Plaza Nelson Mandela (plaza del Revellín)", location: { lat: 35.88742, lng: -5.31093 } },
  espana: { venue: "Plaza de España", location: { lat: 35.886825, lng: -5.310001 } },
  auditorio: { venue: "Teatro Auditorio del Revellín", location: { lat: 35.887596, lng: -5.311143 } },
  sanFrancisco: { venue: "Iglesia de San Francisco", location: { lat: 35.886944, lng: -5.308889 } },
  africa: { venue: "Plaza de África", location: { lat: 35.888455, lng: -5.316678 } },
  juanCarlos: { venue: "Parque Juan Carlos I", location: { lat: 35.891205, lng: -5.305213 } },
  reyes: { venue: "Plaza de los Reyes", location: { lat: 35.887385, lng: -5.308299 } },
  palmeras: { venue: "Paseo de las Palmeras", location: { lat: 35.888819, lng: -5.31483 } },
  marina: { venue: "Auditorio de la Marina", location: { lat: 35.890631, lng: -5.30635 } },
  murallas: { venue: "Murallas Reales", location: { lat: 35.88861, lng: -5.31889 } },
};

/** El Palacio Autonómico (el ayuntamiento) da a la plaza de África: mismas coordenadas, radio algo mayor. */
const palacio = { ...V.africa, venue: "Palacio Autonómico, puerta noble (plaza de África)" };

const ev = (
  p: Partial<Place> & Pick<Place, "slug" | "name" | "summary" | "startsAt" | "endsAt" | "venue" | "location">,
): Place => ({
  kind: "event",
  status: "published",
  neighborhood: "centro",
  categories: ["evento"],
  description: "",
  tip: null,
  indoor: false,
  bestWithWind: null,
  checkInRadius: 120,
  hours: null,
  series: null,
  photo: null,
  howTo: null,
  more: null,
  sources: NAVIDAD,
  shop: null,
  ...p,
});

export const eventosCeuta: Place[] = [
  ev({
    slug: "alumbrado-navidad-2026",
    series: "alumbrado-navidad",
    name: "Alumbrado de Navidad",
    ...V.revellinPaseo,
    summary: "Las luces de Navidad, del Paseo del Revellín a la plaza de los Reyes. Este año también en Hadú.",
    description:
      "Se encendieron el viernes 20 de noviembre. La Ciudad no ha publicado cuándo se apagan: aquí lo dejamos activo hasta Reyes.",
    startsAt: "2026-11-20T20:30:00+01:00",
    endsAt: "2027-01-06T23:59:00+01:00",
    checkInRadius: 200,
    sources: [SRC.alumbrado],
  }),
  ev({
    slug: "belen-institucional-2026",
    name: "Belén de la Ciudad",
    ...V.africa,
    venue: "Palacio Autonómico, planta baja (plaza de África)",
    summary: "El belén del ayuntamiento, en la planta baja del Palacio Autonómico. Hasta el día de Reyes.",
    description: "Se visita en el horario de apertura del edificio, que la noticia no detalla.",
    startsAt: "2026-12-09T18:30:00+01:00",
    endsAt: "2027-01-06T23:59:00+01:00",
    indoor: true,
    checkInRadius: 150,
    sources: [SRC.belenApertura, SRC.belenInauguracion],
  }),
  ev({
    slug: "mercadillo-navideno-2026",
    name: "Mercadillo navideño",
    ...V.mandela,
    summary: "Puestos de Navidad en la plaza del Revellín, del 11 al 20 de diciembre.",
    description: "Abre todas las tardes de 17:00 a 21:00.",
    startsAt: "2026-12-11T17:00:00+01:00",
    endsAt: "2026-12-20T21:00:00+01:00",
    hours: "17:00–21:00",
  }),
  ev({
    slug: "zambomba-jovenes-2026",
    name: "Zambomba joven",
    ...V.mandela,
    summary: "Zambomba con gente joven en la plaza del Revellín.",
    description: "El Faro la llama «de jóvenes flamencos» y Ceuta TV «de jóvenes gitanos»: es la misma, el 16 a las 20:00.",
    startsAt: "2026-12-16T20:00:00+01:00",
    endsAt: "2026-12-16T23:59:00+01:00",
    hours: "20:00",
  }),
  ev({
    slug: "zambomba-rociera-2026",
    name: "Zambomba rociera",
    ...V.espana,
    summary: "Villancicos con aire rociero en la plaza de España.",
    startsAt: "2026-12-17T20:00:00+01:00",
    endsAt: "2026-12-17T23:59:00+01:00",
    hours: "20:00",
  }),
  ev({
    slug: "concierto-banda-ciudad-2026",
    name: "Concierto de Navidad de la Banda Ciudad de Ceuta",
    ...V.espana,
    summary: "La banda de la ciudad toca la Navidad en la calle.",
    startsAt: "2026-12-18T20:00:00+01:00",
    endsAt: "2026-12-18T23:59:00+01:00",
    hours: "20:00",
  }),
  ev({
    slug: "pista-de-hielo-2026",
    name: "Pista de hielo",
    ...V.juanCarlos,
    summary: "Patinar sobre hielo en Ceuta, del 18 de diciembre al 10 de enero.",
    description: "El programa no da el horario de la pista.",
    startsAt: "2026-12-18T00:00:00+01:00",
    endsAt: "2027-01-10T23:59:00+01:00",
    checkInRadius: 150,
  }),
  ev({
    slug: "concierto-mundo-arte-2026",
    name: "Concierto de Navidad de Mundo ARTE",
    ...V.auditorio,
    summary: "Niños y jóvenes de Mundo ARTE en el teatro del Revellín. Entrada: 3 €.",
    startsAt: "2026-12-19T18:00:00+01:00",
    endsAt: "2026-12-19T23:59:00+01:00",
    hours: "18:00",
    indoor: true,
    sources: [SRC.mundoArte],
  }),
  ev({
    slug: "concierto-san-francisco-2026",
    name: "Concierto de Navidad en San Francisco",
    ...V.sanFrancisco,
    summary: "Concierto navideño dentro de la iglesia, con dos pases.",
    startsAt: "2026-12-19T18:30:00+01:00",
    endsAt: "2026-12-19T23:59:00+01:00",
    hours: "18:30 · 21:00",
    indoor: true,
  }),
  ev({
    slug: "belen-viviente-2026",
    name: "Belén viviente",
    ...V.africa,
    summary: "El belén en persona, en la plaza de África.",
    startsAt: "2026-12-19T18:30:00+01:00",
    endsAt: "2026-12-19T21:00:00+01:00",
    hours: "18:30–21:00",
  }),
  ev({
    slug: "drones-navidad-2026",
    name: "Espectáculo de drones navideños",
    ...V.juanCarlos,
    summary: "Figuras de luz en el cielo, hechas con drones.",
    startsAt: "2026-12-20T21:00:00+01:00",
    endsAt: "2026-12-20T23:59:00+01:00",
    hours: "21:00",
    checkInRadius: 250,
  }),
  ev({
    slug: "casa-santa-claus-2026",
    name: "Casa de Santa Claus",
    ...V.reyes,
    summary: "Para los más pequeños: Santa Claus recibe en la plaza de los Reyes, del 21 al 23.",
    startsAt: "2026-12-21T18:00:00+01:00",
    endsAt: "2026-12-23T21:00:00+01:00",
    hours: "18:00–21:00",
  }),
  ev({
    slug: "musica-clasica-navidad-2026-12-22",
    name: "Música de Navidad clásica",
    ...V.africa,
    summary: "Villancicos de los de siempre, en clásico, en la plaza de África.",
    startsAt: "2026-12-22T20:00:00+01:00",
    endsAt: "2026-12-22T23:59:00+01:00",
    hours: "20:00",
    sources: [SRC.ceutatv, SRC.programaPueblo],
  }),
  ev({
    slug: "musica-clasica-navidad-2026",
    name: "Música de Navidad clásica",
    ...V.reyes,
    summary: "Villancicos de los de siempre, en clásico, en la plaza de los Reyes.",
    startsAt: "2026-12-23T20:00:00+01:00",
    endsAt: "2026-12-23T23:59:00+01:00",
    hours: "20:00",
  }),
  ev({
    slug: "historia-de-la-navidad-2026",
    name: "La historia de la Navidad",
    ...V.auditorio,
    summary: "Función de Navidad con música y teatro de la Iglesia Evangélica «Casa de Alabanza». Entrada libre.",
    startsAt: "2026-12-20T19:00:00+01:00",
    endsAt: "2026-12-20T23:59:00+01:00",
    hours: "19:00",
    indoor: true,
    sources: [SRC.historiaNavidadFaro, SRC.historiaNavidadCa],
  }),
  ev({
    slug: "festival-luis-legiones-2026-12-26",
    name: "Festival benéfico Luis Legiones",
    ...V.marina,
    summary: "Orquestas, coro, karaoke, animación infantil y callos y fabada solidarios para ayudar a Luis Legiones.",
    description: "Primer día. Lo organiza Renace Ceuta y el programa es provisional. Las fuentes no dicen si se paga entrada.",
    startsAt: "2026-12-26T13:00:00+01:00",
    endsAt: "2026-12-26T23:59:00+01:00",
    hours: "13:00",
    checkInRadius: 150,
    sources: [SRC.legionesPeriodico, SRC.legionesCeutatv],
  }),
  ev({
    slug: "festival-luis-legiones-2026-12-27",
    name: "Festival benéfico Luis Legiones",
    ...V.marina,
    summary: "Segundo día: cantajuegos, música en directo, paella solidaria y concurso de disfraces infantil.",
    description: "Se cierra con un sorteo solidario a las 19:00. El programa es provisional y las fuentes no dicen si se paga entrada.",
    startsAt: "2026-12-27T12:00:00+01:00",
    endsAt: "2026-12-27T23:59:00+01:00",
    hours: "12:00",
    checkInRadius: 150,
    sources: [SRC.legionesPeriodico, SRC.legionesCeutatv],
  }),
  ev({
    slug: "san-silvestre-2026",
    series: "san-silvestre",
    name: "San Silvestre de Ceuta",
    ...V.africa,
    summary: "La carrera popular de fin de año: 3,6 km por el centro. Antes, la San Silvestre Baby.",
    description: "Las 700 plazas están agotadas, pero se puede ir a animar. La infantil sale a las 11:00 y la popular a las 12:00.",
    howTo: "Sale de la plaza de África, junto al Palacio Autonómico.",
    startsAt: "2026-12-27T11:00:00+01:00",
    endsAt: "2026-12-27T23:59:00+01:00",
    hours: "11:00 · 12:00",
    checkInRadius: 200,
    sources: [SRC.sanSilvestreFaro, SRC.sanSilvestreTv],
  }),
  ev({
    slug: "maravillosos-tenors-2026",
    name: "The Maravillosos Tenors",
    ...V.auditorio,
    summary: "Cuatro voces entre la lírica y el pop cantan villancicos. Entrada: 10 €.",
    startsAt: "2026-12-27T19:30:00+01:00",
    endsAt: "2026-12-27T23:59:00+01:00",
    hours: "19:30",
    indoor: true,
    sources: [SRC.tenors],
  }),
  ev({
    slug: "concierto-ano-nuevo-2027",
    name: "Concierto de Año Nuevo",
    ...V.auditorio,
    summary: "El concierto navideño de la Asociación Amigos de la Música.",
    startsAt: "2027-01-02T19:30:00+01:00",
    endsAt: "2027-01-02T23:59:00+01:00",
    hours: "19:30",
    indoor: true,
  }),
  ev({
    slug: "emisarios-reales-2027-01-02",
    series: "emisarios-reales",
    name: "Emisarios Reales",
    ...palacio,
    summary: "Los Emisarios Reales de los Reyes Magos, en la puerta del ayuntamiento.",
    startsAt: "2027-01-02T18:00:00+01:00",
    endsAt: "2027-01-02T21:00:00+01:00",
    hours: "18:00–21:00",
    checkInRadius: 150,
  }),
  ev({
    slug: "heraldo-real-2027",
    series: "heraldo-real",
    name: "Heraldo Real",
    ...V.reyes,
    summary: "El mensajero de los Reyes va de la plaza de los Reyes a la plaza de África.",
    howTo: "Sale de la plaza de los Reyes y llega a la plaza de África.",
    startsAt: "2027-01-03T19:00:00+01:00",
    endsAt: "2027-01-03T23:59:00+01:00",
    hours: "19:00",
    checkInRadius: 400,
  }),
  ev({
    slug: "emisarios-reales-2027-01-04",
    series: "emisarios-reales",
    name: "Emisarios Reales",
    ...palacio,
    summary: "Segundo día de los Emisarios Reales en la puerta del ayuntamiento.",
    startsAt: "2027-01-04T18:00:00+01:00",
    endsAt: "2027-01-04T21:00:00+01:00",
    hours: "18:00–21:00",
    checkInRadius: 150,
  }),
  ev({
    slug: "cabalgata-reyes-2027",
    series: "cabalgata-reyes",
    name: "Cabalgata de Reyes",
    ...V.palmeras,
    venue: "De la Maestranza al Paseo de las Palmeras",
    summary: "La gran cabalgata: sale de la Maestranza y acaba en el Paseo de las Palmeras.",
    description: "El sello se consigue cerca del final del recorrido, en el Paseo de las Palmeras.",
    startsAt: "2027-01-05T19:00:00+01:00",
    endsAt: "2027-01-05T23:59:00+01:00",
    hours: "19:00",
    checkInRadius: 400,
  }),
  ev({
    slug: "bella-y-bestia-2027",
    name: "Bella y Bestia, el musical",
    ...V.auditorio,
    summary: "Musical con voces en directo en el teatro del Revellín. Entrada: 18 €.",
    howTo: "Entradas en Vive Ceuta (viveceuta.es).",
    startsAt: "2027-01-09T18:00:00+01:00",
    endsAt: "2027-01-09T23:59:00+01:00",
    hours: "18:00",
    indoor: true,
    sources: [SRC.bellaTeleceuta, SRC.bellaPeriodico],
  }),
  ev({
    slug: "panorama-desde-el-puente-2027",
    name: "Panorama desde el puente",
    ...V.auditorio,
    summary: "El drama de Arthur Miller, en el teatro del Revellín. Entrada: 16 €.",
    startsAt: "2027-01-16T19:30:00+01:00",
    endsAt: "2027-01-16T23:59:00+01:00",
    hours: "19:30",
    indoor: true,
    sources: [SRC.panoramaPeriodico, SRC.panoramaTeleceuta],
  }),
  ev({
    slug: "misery-2027",
    name: "Misery",
    ...V.auditorio,
    summary: "El thriller de Stephen King, en teatro: un escritor atrapado en casa de su mayor fan. Entrada: 14 €.",
    howTo: "Entradas en Vive Ceuta (viveceuta.es).",
    startsAt: "2027-01-23T19:30:00+01:00",
    endsAt: "2027-01-23T23:59:00+01:00",
    hours: "19:30",
    indoor: true,
    sources: [SRC.miseryPeriodico, SRC.miseryTeleceuta],
  }),
  ev({
    slug: "ruta-091-2027",
    series: "ruta-091",
    name: "Carrera solidaria Ruta 091",
    ...V.murallas,
    summary: "La carrera de la Policía Nacional: unos 6 km, y 1 km para peques. Lo recaudado va a Plena Inclusión.",
    description:
      "La absoluta sale a las 11:00 y la infantil, sin competir, a las 12:30. Inscripción: 15 € adultos y 10 € peques, con 800 y 200 plazas.",
    howTo: "Salida y meta en las Murallas Reales.",
    startsAt: "2027-01-24T11:00:00+01:00",
    endsAt: "2027-01-24T23:59:00+01:00",
    hours: "11:00 · 12:30",
    checkInRadius: 200,
    sources: [SRC.ruta091Ca, SRC.ruta091Faro],
  }),
];

/** Colección de temporada: cuenta como reto, igual que las temáticas y las rutas. */
export const navidad2026: Collection = {
  slug: "navidad-2026",
  name: "Navidad en Ceuta 2026",
  kind: "season",
  color: "#ED3A3A",
  places: [
    "alumbrado-navidad-2026",
    "mercadillo-navideno-2026",
    "pista-de-hielo-2026",
    "belen-viviente-2026",
    "cabalgata-reyes-2027",
  ],
};

export const eventosCeutaEn: CatalogTranslation["places"] = {
  "alumbrado-navidad-2026": {
    summary: "The Christmas lights, from Paseo del Revellín to Plaza de los Reyes. Hadú has its own this year.",
    description:
      "They were switched on on Friday 20 November. The city hasn't said when they go off: we keep them live here until Three Kings Day.",
  },
  "belen-institucional-2026": {
    summary: "The city's nativity scene, on the ground floor of the Palacio Autonómico. Until Three Kings Day.",
    description: "You can visit while the building is open; the article doesn't give the hours.",
  },
  "festival-luis-legiones-2026-12-26": {
    summary: "Live bands, a choir, karaoke, kids' entertainment and charity stews to help Luis Legiones.",
    description: "Day one. Organised by Renace Ceuta; the programme is provisional. The sources don't say if there's an entry fee.",
  },
  "festival-luis-legiones-2026-12-27": {
    summary: "Day two: kids' singalong, live music, charity paella and a children's costume contest.",
    description: "It ends with a charity draw at 19:00. The programme is provisional and the sources don't say if there's an entry fee.",
  },
  "mercadillo-navideno-2026": {
    summary: "Christmas stalls on the Revellín square, 11 to 20 December.",
    description: "Open every afternoon from 17:00 to 21:00.",
  },
  "zambomba-jovenes-2026": {
    summary: "A zambomba (Christmas carols with friction drums) by young people on the Revellín square.",
    description: "Local papers call it two slightly different names, but it's the same one: the 16th at 20:00.",
  },
  "zambomba-rociera-2026": { summary: "Christmas carols with a rociero (Andalusian pilgrimage) feel on Plaza de España." },
  "concierto-banda-ciudad-2026": { summary: "The city band plays Christmas music in the street." },
  "pista-de-hielo-2026": {
    summary: "Ice skating in Ceuta, 18 December to 10 January.",
    description: "The programme doesn't give the rink's opening hours.",
  },
  "concierto-mundo-arte-2026": { summary: "Kids and teenagers from Mundo ARTE at the Revellín theatre. Tickets: €3." },
  "concierto-san-francisco-2026": { summary: "A Christmas concert inside the church, two sessions." },
  "belen-viviente-2026": { summary: "A living nativity scene on Plaza de África." },
  "drones-navidad-2026": { summary: "Light figures in the sky, drawn by drones." },
  "casa-santa-claus-2026": { summary: "For the little ones: Santa Claus is in Plaza de los Reyes, 21 to 23 December." },
  "musica-clasica-navidad-2026-12-22": { summary: "The classic carols, played classical, on Plaza de África." },
  "musica-clasica-navidad-2026": { summary: "The classic carols, played classical, on Plaza de los Reyes." },
  "maravillosos-tenors-2026": { summary: "Four voices between opera and pop sing Christmas carols. Tickets: €10." },
  "concierto-ano-nuevo-2027": { summary: "The Christmas concert of the Friends of Music association." },
  "heraldo-real-2027": {
    summary: "The Three Kings' herald walks from Plaza de los Reyes to Plaza de África.",
    howTo: "Starts on Plaza de los Reyes and ends on Plaza de África.",
  },
  "historia-de-la-navidad-2026": {
    summary: "A Christmas show with music and theatre by the «Casa de Alabanza» Evangelical church. Free entry.",
  },
  "san-silvestre-2026": {
    summary: "The end-of-year fun run: 3.6 km through the centre, with a kids' race first.",
    description: "All 700 places are taken, but you can go and cheer. Kids start at 11:00, the main race at 12:00.",
    howTo: "Starts on Plaza de África, next to the Palacio Autonómico.",
  },
  "emisarios-reales-2027-01-02": { summary: "The Three Kings' royal envoys, at the town hall door." },
  "emisarios-reales-2027-01-04": { summary: "Second day of the Three Kings' envoys at the town hall door." },
  "bella-y-bestia-2027": {
    summary: "A musical with live voices at the Revellín theatre. Tickets: €18.",
    howTo: "Tickets on Vive Ceuta (viveceuta.es).",
  },
  "panorama-desde-el-puente-2027": { summary: "Arthur Miller's drama at the Revellín theatre. Tickets: €16." },
  "misery-2027": {
    summary: "Stephen King's thriller on stage: a writer trapped in his biggest fan's house. Tickets: €14.",
    howTo: "Tickets on Vive Ceuta (viveceuta.es).",
  },
  "ruta-091-2027": {
    summary: "The National Police charity run: about 6 km, plus 1 km for kids. Proceeds go to Plena Inclusión.",
    description:
      "The main race starts at 11:00 and the non-competitive kids' run at 12:30. Entry: €15 adults, €10 kids, with 800 and 200 places.",
    howTo: "Starts and finishes at the Murallas Reales.",
  },
  "cabalgata-reyes-2027": {
    summary: "The big Three Kings parade: from the Maestranza to Paseo de las Palmeras.",
    description: "You get the stamp near the end of the route, on Paseo de las Palmeras.",
  },
};
