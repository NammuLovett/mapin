import type { Catalog } from "./types";

/** Traducción parcial de un catálogo: lo que falte se queda en español. */
export interface CatalogTranslation {
  places: Record<string, { summary?: string; description?: string; tip?: string; howTo?: string; more?: string; photoAlt?: string; perk?: string; perkConditions?: string }>;
  neighborhoods: Record<string, string>;
  categories: Record<string, string>;
  collections: Record<string, string>;
  /** Texto de presentación de las rutas. */
  collectionIntros?: Record<string, string>;
  levels: Record<number, { name?: string; rule?: string; unlocks?: string }>;
}

/** Devuelve el catálogo con los textos traducidos. Slugs, coordenadas y reglas no cambian. */
export function localizeCatalog(catalog: Catalog, tr: CatalogTranslation | null): Catalog {
  if (!tr) return catalog;
  return {
    ...catalog,
    places: catalog.places.map((p) => {
      const x = tr.places[p.slug];
      if (!x) return p;
      return {
        ...p,
        summary: x.summary ?? p.summary,
        description: x.description ?? p.description,
        tip: p.tip && x.tip ? { ...p.tip, text: x.tip } : p.tip,
        howTo: x.howTo ?? p.howTo,
        more: x.more ?? p.more,
        photo: p.photo && x.photoAlt ? { ...p.photo, alt: x.photoAlt } : p.photo,
        shop:
          p.shop?.perk && (x.perk || x.perkConditions)
            ? { ...p.shop, perk: { text: x.perk ?? p.shop.perk.text, conditions: x.perkConditions ?? p.shop.perk.conditions } }
            : p.shop,
      };
    }),
    neighborhoods: catalog.neighborhoods.map((n) => ({ ...n, name: tr.neighborhoods[n.slug] ?? n.name })),
    categories: catalog.categories.map((c) => ({ ...c, name: tr.categories[c.slug] ?? c.name })),
    collections: catalog.collections.map((c) => ({
      ...c,
      name: tr.collections[c.slug] ?? c.name,
      intro: tr.collectionIntros?.[c.slug] ?? c.intro,
    })),
    levels: catalog.levels.map((l) => ({ ...l, ...tr.levels[l.rank] })),
  };
}
