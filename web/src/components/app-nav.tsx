"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "./site/brand-logo";
import { usePassport } from "./passport-provider";
import { useAppLang, useAppText, type AppText } from "@/i18n/app";

/** Las pantallas que existen de verdad. Planes y Consejos vuelven cuando tengan contenido. */
const items = [
  { href: "/mapa", label: (t: AppText) => t.nav.map, icon: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14" },
  { href: "/cartilla", label: (t: AppText) => t.nav.stamps, icon: "stamp" },
  { href: "/cuenta", label: (t: AppText) => t.nav.account, icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0" },
];

function Icon({ d }: { d: string }) {
  if (d === "stamp")
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" />
        <circle cx="12" cy="12" r="5" />
      </svg>
    );
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function useActive() {
  const path = usePathname();
  return (href: string) => path === href || path.startsWith(href + "/") || (href === "/mapa" && path.startsWith("/lugar"));
}

/** Barra inferior en el móvil (como en tu Figma "APP"). */
export function BottomNav() {
  const path = usePathname();
  const active = useActive();
  const { progress } = usePassport();
  const t = useAppText();
  if (path.startsWith("/q/")) return null;
  return (
    <nav
      aria-label={t.nav.label}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-gris-claro bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-3 gap-1.5 px-3 py-2">
        {items.map((it) => {
          const on = active(it.href);
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={on ? "page" : undefined}
                className={`relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-md py-1 text-[14px] leading-tight font-bold whitespace-nowrap transition-colors duration-150 ${on ? "bg-marca-boton text-white" : "text-noche"}`}
              >
                <span className="flex items-center gap-1.5">
                  <Icon d={it.icon} />
                  {it.href === "/cartilla" && (
                    <span className={`rounded-full px-1.5 text-[12px] tabular-nums ${on ? "bg-white text-marca-texto" : "bg-menta text-marca-texto"}`}>
                      {progress.stamps}/{progress.totalStamps}
                    </span>
                  )}
                </span>
                {it.label(t)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Menú lateral de escritorio (Figma "Menú Escritorio"): logo, secciones y tu progreso siempre a la vista. */
export function SideNav() {
  const active = useActive();
  const { progress, demo } = usePassport();
  const t = useAppText();
  const [lang, setLang] = useAppLang();
  const pct = Math.round((progress.stamps / Math.max(1, progress.totalStamps)) * 100);
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-gris-claro bg-white px-5 py-6 lg:flex">
      <Link href={`/${lang}`} className="rounded-md" aria-label={t.nav.home}>
        <BrandLogo label="Mapin" className="h-12 w-auto" />
      </Link>
      <nav aria-label={t.nav.label} className="mt-10">
        <ul className="space-y-2">
          {items.map((it) => {
            const on = active(it.href);
            return (
              <li key={it.href}>
                <Link
                  href={it.href}
                  aria-current={on ? "page" : undefined}
                  className={`flex min-h-12 items-center gap-3 rounded-md px-4 text-[16px] font-bold transition-colors duration-150 ${on ? "bg-marca-boton text-white" : "text-gris hover:bg-menta hover:text-noche"}`}
                >
                  <Icon d={it.icon} />
                  {it.label(t)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-auto rounded-xl bg-menta p-4">
        <p className="text-[14px] font-bold text-marca-texto">{t.level.youAre} {progress.level.name}</p>
        <p className="mt-1 text-[28px] leading-none font-black text-noche tabular-nums">
          {progress.stamps}
          <span className="text-[17px] text-gris">/{progress.totalStamps} {t.level.stamps}</span>
        </p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white" aria-hidden="true">
          <div className="h-full rounded-full bg-marca transition-[width] duration-500" style={{ width: `${pct}%` }} />
        </div>
        {progress.nextLevel && (
          <p className="mt-3 text-[14px] leading-snug text-gris">
            {t.level.next} <strong className="text-noche">{progress.nextLevel.name}</strong>
          </p>
        )}
      </div>
      {demo && (
        <Link href="/demo/qr" className="mt-3 rounded-md px-2 py-1.5 text-[14px] font-bold text-marca-texto underline">
          {t.nav.demoQr}
        </Link>
      )}
      <button
        type="button"
        lang={lang === "es" ? "en" : "es"}
        onClick={() => setLang(lang === "es" ? "en" : "es")}
        className="mt-2 min-h-11 rounded-md px-2 text-left text-[14px] font-bold text-noche underline"
      >
        {t.nav.lang}
        <span className="sr-only"> ({t.nav.langLabel})</span>
      </button>
    </aside>
  );
}
