export const locales = ["es", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "es";

export const hasLocale = (l: string): l is Locale => (locales as readonly string[]).includes(l);

/** URL pública. Aún no hay dominio: se fija con NEXT_PUBLIC_SITE_URL al desplegar. */
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/**
 * Datos del titular. Mapin es todavía un proyecto: mientras no se definan estas variables,
 * el aviso legal muestra un texto genérico y no se publica ningún dato personal.
 */
export const owner = {
  name: process.env.NEXT_PUBLIC_OWNER_NAME ?? null,
  taxId: process.env.NEXT_PUBLIC_OWNER_TAX_ID ?? null,
  address: process.env.NEXT_PUBLIC_OWNER_ADDRESS ?? null,
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? null,
};

/** Hay datos del titular publicados (cuando Mapin pase de proyecto a servicio). */
export const ownerPublished = Boolean(owner.name && owner.email);

/** Versión de los textos legales. Si cambia el texto de un consentimiento, se sube y se vuelve a pedir. */
export const policyVersion = "2026-12-16";
