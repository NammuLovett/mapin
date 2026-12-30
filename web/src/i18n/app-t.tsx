"use client";

import { useEffect } from "react";
import { useAppLang, useAppText, type AppText } from "./app";

type Section = { [K in keyof AppText]: AppText[K] extends Record<string, unknown> ? K : never }[keyof AppText];

/** Texto de la app dentro de un componente de servidor: <AppT s="place" k="back" />. */
export function AppT<S extends Section>({ s, k }: { s: S; k: { [K in keyof AppText[S]]: AppText[S][K] extends string ? K : never }[keyof AppText[S]] }) {
  const t = useAppText();
  return <>{t[s][k] as string}</>;
}

/** Pone en <html lang> el idioma de la app y, en la web pública, recuerda el elegido. */
export function LangSync({ lang }: { lang?: "es" | "en" }) {
  const [current, set] = useAppLang();
  useEffect(() => {
    if (lang && lang !== current) set(lang);
    else document.documentElement.lang = current;
  }, [lang, current, set]);
  return null;
}
