// Modelo de dominio de Mapin v2. Refleja el esquema de supabase/migrations.

/** Tipos de contenido acordados en el documento de posicionamiento. */
export type PlaceKind =
  | "fixed" // Lugar fijo: monumento, mirador. Curado por el equipo o el destino.
  | "community" // Local propuesto por la comunidad (3 recomendaciones de Vecinos).
  | "event" // Evento con fecha de inicio y fin.
  | "custom" // Costumbre: "Tómate un té moruno". Sin ubicación fija.
  | "shop"; // Comercio local adherido. Sale por méritos, nadie paga por salir; no cuenta para niveles ni barrios.

export type PlaceStatus = "pending" | "review" | "published" | "stale" | "archived";

export type WindName = "levante" | "poniente";

export type CheckInMethod = "qr" | "gps" | "honor";

export interface City {
  slug: string;
  name: string;
  center: [lng: number, lat: number];
  zoom: number;
  /** Código INE del municipio para AEMET (Ceuta: 51001). */
  aemetMunicipio: string;
}

export interface Neighborhood {
  slug: string;
  name: string;
  color: string;
}

export interface Category {
  slug: string;
  name: string;
}

export interface Place {
  slug: string;
  kind: PlaceKind;
  status: PlaceStatus;
  name: string;
  neighborhood: string | null; // slug
  categories: string[]; // slugs
  /** null en costumbres. */
  location: { lat: number; lng: number } | null;
  summary: string;
  description: string;
  /** Consejo local firmado. */
  tip: { text: string; author: string } | null;
  indoor: boolean;
  /** Playas y sitios que mejoran con un viento concreto. Pendiente de confirmar con locales. */
  bestWithWind: WindName | null;
  /** Radio en metros para validar el check-in por GPS. */
  checkInRadius: number;
  /** Eventos: el sello vale entre startsAt y endsAt (hora de Ceuta). */
  startsAt: string | null;
  endsAt: string | null;
  /** Eventos: dónde es, con el nombre que usa la gente («Plaza de los Reyes»). */
  venue: string | null;
  /** Eventos: horario tal y como lo publica la fuente («17:00 a 21:00»). Sin hora publicada: null. */
  hours: string | null;
  /**
   * Eventos que se repiten cada año: cada edición es un sitio con su propio sello
   * (romeria-san-antonio-2027) y todas comparten serie (romeria-san-antonio).
   */
  series?: string | null;
  /** Foto con licencia libre (Wikimedia Commons). El crédito se enseña siempre junto a la foto. */
  photo: Photo | null;
  /** Cómo llegar: indicaciones en texto llano, sin inventar líneas de bus ni horarios. */
  howTo: string | null;
  /** «Ver más»: historia, curiosidades y consejos. Párrafos separados por una línea en blanco. */
  more: string | null;
  /** De dónde sale cada dato del texto. */
  sources: Source[];
  /** Solo comercios (kind "shop"): ventaja para quien sella y si la tienda confirma compras. */
  shop: ShopInfo | null;
}

/** Qué ofrece un comercio adherido. La ventaja la pone la tienda; Mapin no cobra por salir. */
export interface ShopInfo {
  /** Ventaja tras sellar, p. ej. «10 % en tu compra». null si la tienda no ofrece nada. */
  perk: { text: string; conditions: string | null } | null;
  /** true: el personal puede confirmar compras (cuentan para campañas tipo «compra en 5 comercios»). */
  purchases: boolean;
  /** false mientras la tienda no haya confirmado por escrito la ventaja y los datos. */
  confirmed: boolean;
}

/** Uso de un comercio confirmado por el personal en el móvil del cliente. */
export type ShopUseKind = "perk" | "purchase";

export interface ShopUse {
  place: string; // slug
  kind: ShopUseKind;
  at: string; // ISO
  /** Importe de la compra en céntimos, tecleado por la tienda. */
  amountCents?: number;
}

/**
 * Campaña de comercio (p. ej. de la Cámara de Comercio): «compra en 5 comercios distintos y entras en el sorteo».
 * Va aparte de las colecciones para no tocar los niveles.
 */
export interface Campaign {
  slug: string;
  name: string;
  /** Quién la organiza, tal cual se enseña: «Cámara de Comercio de Ceuta». */
  organizer: string;
  startsAt: string;
  endsAt: string;
  /** Comercios distintos con compra confirmada que hacen falta. */
  distinctShops: number;
  /** Solo cuentan comercios de estos rubros (categorías). Vacío: todos los adheridos. */
  rubros: string[];
  prize: string;
}

export interface Photo {
  /** Ruta en /public, p. ej. /img/lugares/banos-arabes.webp */
  src: string;
  alt: string;
  author: string;
  /** Nombre corto de la licencia: «CC BY-SA 4.0». */
  license: string;
  licenseUrl: string;
  /** Página del archivo original en Commons. */
  sourceUrl: string;
}

export interface Source {
  label: string;
  url: string;
}

export type CollectionKind = "neighborhood" | "theme" | "express" | "season";

export interface Collection {
  slug: string;
  name: string;
  kind: CollectionKind;
  color: string;
  places: string[]; // slugs
  /** Solo rutas: tema para la etiqueta de la tarjeta (historia, leyendas…). */
  theme?: RouteTheme | null;
  /** Solo rutas: de qué va, en una o dos frases. */
  intro?: string | null;
}

export type RouteTheme = "clasica" | "historia" | "leyendas" | "museos" | "playas" | "deporte";

export interface Level {
  rank: number;
  name: string;
  rule: string;
  unlocks: string;
  requirement: LevelRequirement;
}

export interface LevelRequirement {
  /** Barrios completos (colecciones de tipo «neighborhood»). */
  completedNeighborhoods?: number;
  /** Retos completos (cualquier colección que no sea un barrio: temáticas, exprés, de temporada). */
  completedChallenges?: number;
  /** Colecciones completas como mínimo, de cualquier tipo. */
  completedCollections?: number;
  /** Barrios distintos con al menos un sello. */
  distinctNeighborhoods?: number;
  /** Días desde el primer check-in. */
  daysActive?: number;
  /** Porcentaje (0-1) de lugares fijos publicados con sello. */
  cityCompletion?: number;
}

export interface CheckIn {
  place: string; // slug
  method: CheckInMethod;
  at: string; // ISO
}

/** Una vuelta a un sitio ya sellado (o la primera). Como mucho una por sitio y día en Ceuta. */
export interface Visit {
  place: string; // slug
  at: string; // ISO
}

export interface Catalog {
  city: City;
  neighborhoods: Neighborhood[];
  categories: Category[];
  places: Place[];
  collections: Collection[];
  levels: Level[];
  /** Campañas de comercio. Opcional: una ciudad puede no tener ninguna. */
  campaigns?: Campaign[];
  /** La base de datos no ha respondido y esto es una copia: la app avisa de que puede faltar algo. */
  outdated?: boolean;
}
