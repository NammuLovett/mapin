"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/i18n/config";

/** Cambia /es/... por /en/... (y al revés) manteniendo la página. */
export function LanguageSwitch({
  lang,
  label,
  otherName,
  otherShort,
}: {
  lang: Locale;
  label: string;
  otherName: string;
  otherShort: string;
}) {
  const path = usePathname();
  const other: Locale = lang === "es" ? "en" : "es";
  const href = path.replace(new RegExp(`^/${lang}(?=/|$)`), `/${other}`);
  return (
    <Link
      href={href}
      hrefLang={other}
      lang={other}
      className="chip min-h-11 text-sm"
      aria-label={`${label}: ${otherName}`}
    >
      {otherShort}
    </Link>
  );
}
