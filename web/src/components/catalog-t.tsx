"use client";

import { usePassport } from "./passport-provider";

type Field = "summary" | "description" | "tip" | "howTo" | "more" | "hood" | "collection";

/**
 * Texto del catálogo en el idioma de la app, para páginas de servidor (la ficha de un sitio).
 * El servidor pinta el español y aquí se cambia si la app está en inglés.
 */
export function CatalogT({ slug, field, fallback }: { slug: string; field: Field; fallback: string }) {
  const { catalog } = usePassport();
  const place = catalog.places.find((p) => p.slug === slug);
  if (!place) return <>{fallback}</>;
  switch (field) {
    case "summary":
      return <>{place.summary}</>;
    case "description":
      return <>{place.description}</>;
    case "tip":
      return <>{place.tip?.text ?? fallback}</>;
    case "howTo":
      return <>{place.howTo ?? fallback}</>;
    case "more":
      return (
        <>
          {(place.more ?? fallback).split(/\n\s*\n/).map((par, i) => (
            <p key={i}>{par}</p>
          ))}
        </>
      );
    case "hood":
      return <>{catalog.neighborhoods.find((n) => n.slug === place.neighborhood)?.name ?? fallback}</>;
    case "collection":
      return <>{catalog.collections.find((c) => c.kind === "neighborhood" && c.places.includes(slug))?.name ?? fallback}</>;
  }
}

/** Nombre de una categoría en el idioma de la app. */
export function CategoryT({ slug, fallback }: { slug: string; fallback: string }) {
  const { catalog } = usePassport();
  return <>{catalog.categories.find((c) => c.slug === slug)?.name ?? fallback}</>;
}
