import type { Metadata } from "next";
import { locales, type Locale } from "./config";

/** Título, descripción, canónica, hreflang y Open Graph de una página pública. */
export function pageMetadata(lang: Locale, path: string, title: string, description: string): Metadata {
  const languages = Object.fromEntries(locales.map((l) => [l, `/${l}${path}`]));
  return {
    title,
    description,
    alternates: { canonical: `/${lang}${path}`, languages: { ...languages, "x-default": `/es${path}` } },
    openGraph: {
      title,
      description,
      url: `/${lang}${path}`,
      siteName: "Mapin",
      locale: lang === "es" ? "es_ES" : "en_GB",
      type: "website",
    },
    twitter: { card: "summary", title, description },
  };
}
