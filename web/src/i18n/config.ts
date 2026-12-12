export const locales = ["es", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "es";

export const hasLocale = (l: string): l is Locale => (locales as readonly string[]).includes(l);

/** URL pública. Aún no hay dominio: se fija con NEXT_PUBLIC_SITE_URL al desplegar. */
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** Datos del titular (persona física). Pendientes: no se inventan. */
export const owner = {
  name: process.env.NEXT_PUBLIC_OWNER_NAME ?? "[PENDIENTE: nombre y apellidos del titular]",
  taxId: process.env.NEXT_PUBLIC_OWNER_TAX_ID ?? "[PENDIENTE: NIF]",
  address: process.env.NEXT_PUBLIC_OWNER_ADDRESS ?? "[PENDIENTE: domicilio a efectos de notificaciones]",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "[PENDIENTE: correo de contacto]",
};

/** Versión de los textos legales. Si cambia el texto de un consentimiento, se sube y se vuelve a pedir. */
export const policyVersion = "2026-12-12";
