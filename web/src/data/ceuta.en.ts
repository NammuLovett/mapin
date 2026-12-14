import type { CatalogTranslation } from "@/lib/catalog-i18n";

/**
 * Textos en inglés del catálogo de Ceuta. Los nombres propios (Murallas Reales, Monte Hacho…) no se traducen.
 * Mismo aviso que en ceuta.ts: son borradores por revisar con gente de Ceuta.
 */
export const ceutaEn: CatalogTranslation = {
  places: {
    "murallas-reales": {
      summary: "A fortress with a navigable moat that crosses the city from sea to sea.",
      description: "Arabs, Portuguese and Spaniards built it over the centuries. The San Felipe moat joins the two bays.",
      tip: "Go at sunset and look at it from the bridge. Then have a Moroccan mint tea in the centre.",
    },
    "plaza-de-africa": { summary: "Ceuta's main square, between the cathedral and the sanctuary." },
    "santuario-de-africa": { summary: "The sanctuary of Ceuta's patron saint." },
    catedral: { summary: "A cathedral built on the site of the old main mosque." },
    "museo-del-revellin": { summary: "Contemporary art right in the centre. The perfect plan if it rains." },
    "fortaleza-del-hacho": { summary: "The highest point of the Almina peninsula, with the Strait at your feet." },
    "ermita-de-san-antonio": { summary: "A hermitage and viewpoint. It fills up in June for the pilgrimage." },
    "castillo-del-desnarigado": { summary: "A small fort by the sea with a military museum." },
    "faro-de-punta-almina": { summary: "The lighthouse on the eastern tip. Africa on one side, Europe on the other." },
    "estacion-maritima": { summary: "Where it all starts if you arrive by ferry." },
    "parque-maritimo": { summary: "Saltwater pools next to the city walls." },
    "playa-la-ribera": { summary: "A city beach a short walk from the walls." },
    "playa-el-chorrillo": { summary: "The big beach on the south side, with a promenade." },
    "mirador-de-isabel-ii": { summary: "The best photo of all of Ceuta, with Monte Hacho behind." },
    "playa-de-benitez": { summary: "A quiet beach on the north bay." },
    calamocarro: { summary: "Pine woods and a cove to get away from the centre." },
    "te-moruno": { summary: "With fresh mint and nice and sweet. Any place that serves it counts." },
    campero: { summary: "Ceuta's sandwich. Every neighbourhood has its favourite." },
    "evento-ejemplo-revellin": { summary: "A made-up event to test the agenda with check-in." },
  },
  neighborhoods: { centro: "Centre", "puerto": "Port and La Ribera", "campo-exterior": "Outer area" },
  categories: {
    monumento: "Monument",
    vistas: "Views",
    plaza: "Square",
    museo: "Museum",
    playa: "Beach",
    naturaleza: "Nature",
    ocio: "Leisure",
    llegada: "Arrival",
    sabores: "Flavours",
    evento: "Event",
  },
  collections: {
    "barrio-centro": "Centre",
    "barrio-puerto": "Port and La Ribera",
    "barrio-campo-exterior": "Outer area",
    "sabores-de-ceuta": "Flavours of Ceuta",
    "ruta-expres-48h": "48-hour express route",
    "ruta-paseo-centro": "A stroll through the centre",
  },
  levels: {
    1: { name: "Tourist", rule: "Your first stamp", unlocks: "See the map, check in and save places to visit" },
    2: { name: "Explorer", rule: "1 complete collection and 2 neighbourhoods", unlocks: "“Do it like a local” challenges and partner rewards" },
    3: { name: "Local", rule: "3 collections, 4 neighbourhoods and one month", unlocks: "Suggest places and have your recommendation count" },
    4: { name: "Honorary Caballa", rule: "Almost all of Ceuta", unlocks: "Create collections and appear in “Locals”" },
  },
};
