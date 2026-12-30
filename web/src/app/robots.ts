import type { MetadataRoute } from "next";
import { siteUrl } from "@/i18n/config";

/**
 * Rastreo abierto salvo rutas sin valor para buscadores.
 * PENDIENTE (preguntar a Nammu): qué rastreadores de IA se permiten para citar y cuáles para entrenar.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/q/", "/demo/", "/auth/", "/gestion", "/tienda", "/proponer", "/es/login", "/en/login"] }],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
