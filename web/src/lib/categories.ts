import type { Place } from "./types";

/**
 * Grupos de categorías que se ven en el mapa (filtro e icono del pin).
 * Juntan las etiquetas finas del catálogo en seis que se entienden de un vistazo.
 * Un sitio cae en el primer grupo que case con su primera categoría que tenga grupo.
 */
export const CATEGORY_GROUPS = [
  { slug: "monumentos", categories: ["monumento", "plaza"] },
  { slug: "museos", categories: ["museo"] },
  { slug: "playas", categories: ["playa"] },
  { slug: "vistas", categories: ["vistas", "naturaleza"] },
  { slug: "sabores", categories: ["sabores"] },
  { slug: "eventos", categories: ["evento"] },
  // Capa aparte: los comercios solo salen en el mapa con este filtro puesto.
  { slug: "comercio", categories: ["comercio"] },
] as const;

/**
 * Rubros de comercio: sirven para «¿dónde gasto el bono en…?». Un comercio lleva "comercio" y uno o más rubros.
 * El filtro solo enseña los rubros que tienen algún comercio publicado.
 */
export const RUBROS = [
  "cafe-te",
  "alimentacion",
  "bebe-infancia",
  "moda",
  "hogar",
  "salud-belleza",
  "libros-ocio",
  "restauracion",
] as const;

export type Rubro = (typeof RUBROS)[number];

export const isRubro = (c: string): c is Rubro => (RUBROS as readonly string[]).includes(c);

export type CategoryGroup = (typeof CATEGORY_GROUPS)[number]["slug"];

export function groupOf(
  place: Pick<Place, "categories">,
): CategoryGroup | null {
  for (const c of place.categories) {
    const g = CATEGORY_GROUPS.find((x) =>
      (x.categories as readonly string[]).includes(c),
    );
    if (g) return g.slug;
  }
  return null;
}

/** Un sitio entra en el filtro si alguna de sus categorías es del grupo (un museo-monumento sale en los dos). */
export function inGroup(
  place: Pick<Place, "categories">,
  group: CategoryGroup,
): boolean {
  const g = CATEGORY_GROUPS.find((x) => x.slug === group)!;
  return place.categories.some((c) =>
    (g.categories as readonly string[]).includes(c),
  );
}

/** Trazos SVG (24×24, línea) de cada grupo. Sirven para el pin (HTML) y para los botones del filtro (React). */
export const GROUP_ICON: Record<CategoryGroup | "otro", string> = {
  // Columna clásica
  monumentos: '<path d="M4 20h16M5 9h14M12 4 4 8h16zM7 9v9M12 9v9M17 9v9"/>',
  // Marco de cuadro
  museos:
    '<rect x="4" y="5" width="16" height="14" rx="1"/><path d="m7 16 3.5-4 2.5 3 2-2 2 3"/>',
  // Olas
  playas:
    '<path d="M3 15c2 0 2-1.5 4.5-1.5S10 15 12 15s2-1.5 4.5-1.5S19 15 21 15M3 19c2 0 2-1.5 4.5-1.5S10 19 12 19s2-1.5 4.5-1.5S19 19 21 19"/><circle cx="16" cy="7" r="3"/>',
  // Montaña
  vistas: '<path d="m3 19 6-10 4 6 2-3 6 7z"/>',
  // Vaso de té
  sabores: '<path d="M6 8h12l-1.5 11h-9zM9 4c0 1 1 1 1 2M13 4c0 1 1 1 1 2"/>',
  // Bolsa de la compra
  comercio: '<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
  // Calendario
  eventos:
    '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  otro: '<circle cx="12" cy="12" r="3"/>',
};

export const iconSvg = (group: CategoryGroup | null, size = 16) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GROUP_ICON[group ?? "otro"]}</svg>`;
