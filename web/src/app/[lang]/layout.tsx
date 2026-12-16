import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandLogo } from "@/components/site/brand-logo";
import { LanguageSwitch } from "@/components/site/language-switch";
import { hasLocale, locales, siteUrl } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { LangSync } from "@/i18n/app-t";
import { fontVariables } from "../fonts";
import "../globals.css";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "Mapin",
};

export const viewport: Viewport = {
  themeColor: "#00AC8D",
  width: "device-width",
  initialScale: 1,
};

export default async function PublicLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <html lang={lang} className={`${fontVariables} antialiased`} suppressHydrationWarning>
      <body className="min-h-dvh font-sans">
        <LangSync lang={lang} />
        <a
          href="#contenido"
          className="sr-only z-50 rounded-md bg-marca-boton px-4 py-2 font-bold text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
        >
          {t.common.skipToContent}
        </a>
        <header className="sticky top-0 z-40 border-b border-gris-claro/70 bg-white/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
            <Link href={`/${lang}`} className="rounded-md">
              <BrandLogo label={t.common.logoSlot} className="h-10 w-auto" />
            </Link>
            <nav aria-label={t.common.brand} className="flex items-center gap-1 sm:gap-3">
              <Link href="/mapa" className="hidden rounded-md px-3 py-2 text-[15px] font-bold text-noche hover:text-marca-texto sm:block">
                {t.footer.map}
              </Link>
              <LanguageSwitch
                lang={lang}
                label={t.common.languageLabel}
                otherName={t.common.otherLanguageName}
                otherShort={t.common.otherLanguageShort}
              />
              <Link href={`/${lang}/login`} className="btn-primary min-h-10 px-5 text-[15px]">
                {t.common.login}
              </Link>
            </nav>
          </div>
        </header>
        <main id="contenido" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <footer className="bg-noche text-white">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr_1.4fr]">
            <div>
              <BrandLogo label={t.common.logoSlot} tone="light" className="h-14 w-auto" />
            </div>
            <nav aria-labelledby="pie-menu">
              <h2 id="pie-menu" className="text-[15px] font-black">{t.footer.menu}</h2>
              <ul className="mt-4 space-y-2 text-[15px] text-white/75">
                <li><Link href={`/${lang}`} className="hover:text-white">{t.footer.home}</Link></li>
                <li><Link href="/mapa" className="hover:text-white">{t.footer.map}</Link></li>
                <li><Link href="/cartilla" className="hover:text-white">{t.footer.stamps}</Link></li>
              </ul>
            </nav>
            <nav aria-labelledby="pie-legal">
              <h2 id="pie-legal" className="text-[15px] font-black">{t.footer.company}</h2>
              <ul className="mt-4 space-y-2 text-[15px] text-white/75">
                <li><Link href={`/${lang}/legal`} className="hover:text-white">{t.footer.legal}</Link></li>
                <li><Link href={`/${lang}/privacy`} className="hover:text-white">{t.footer.privacy}</Link></li>
              </ul>
            </nav>
            <div>
              <h2 className="text-[15px] font-black">{t.footer.credits}</h2>
              <ul className="mt-4 space-y-2 text-[14px] text-white/75">
                <li>{t.footer.mapCredit}</li>
                <li>{t.footer.weatherCredit}</li>
                <li>
                  <a href="https://storyset.com" className="underline hover:text-white">{t.footer.illustrationCredit}</a>
                </li>
                <li>
                  <a href="https://github.com/NammuLovett/mapin/blob/v2/web/public/img/CREDITOS.md" className="underline hover:text-white">
                    {t.footer.photoCredit}
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <p className="mx-auto w-full max-w-6xl border-t border-white/10 px-5 py-6 text-[14px] text-white/60 sm:px-8">{t.footer.copyright}</p>
        </footer>
              </body>
    </html>
  );
}
