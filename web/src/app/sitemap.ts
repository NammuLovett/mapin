import type { MetadataRoute } from "next";
import { ceuta } from "@/data/ceuta";
import { locales, siteUrl } from "@/i18n/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const pub = ["", "/privacy", "/legal"].map((path) => ({
    url: `${siteUrl}/es${path}`,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${siteUrl}/${l}${path}`])) },
  }));
  const en = ["", "/privacy", "/legal"].map((path) => ({ url: `${siteUrl}/en${path}` }));
  const places = ceuta.places.filter((p) => p.status === "published").map((p) => ({ url: `${siteUrl}/lugar/${p.slug}` }));
  return [...pub, ...en, ...places];
}
