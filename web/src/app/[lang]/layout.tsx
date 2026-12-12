import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandLogo } from "@/components/site/brand-logo";
import { LanguageSwitch } from "@/components/site/language-switch";
import { hasLocale, locales, siteUrl } from "@/i18n/config";
import { getDictionary } from "@/i18n";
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
  themeColor: "#1D3FBF",
  width: "device-width",
  initialScale: 1,
};

export default async function PublicLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <html lang={lang} className={`${fontVariables} antialiased`}>
      <body className="min-h-dvh font-sans">
        <a
          href="#contenido"
          className="sr-only z-50 rounded-full bg-subrayado px-4 py-2 font-bold text-tinta focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
        >
          {t.common.skipToContent}
        </a>
        <header className="riso-field on-blue text-papel">
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
            <Link href={`/${lang}`} className="rounded-xl">
              <BrandLogo label={t.common.logoSlot} />
            </Link>
            <nav aria-label={t.common.brand} className="flex items-center gap-1">
              <LanguageSwitch
                lang={lang}
                label={t.common.languageLabel}
                otherName={t.common.otherLanguageName}
                otherShort={t.common.otherLanguageShort}
              />
              <Link href={`/${lang}/login`} className="btn-outline min-h-11 px-4 text-[15px] text-papel">
                {t.common.login}
              </Link>
            </nav>
          </div>
        </header>
        <main id="contenido" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <footer className="on-blue bg-tinta text-papel">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-5 py-8 text-[15px] sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              <li>
                <Link href={`/${lang}/legal`} className="underline">
                  {t.footer.legal}
                </Link>
              </li>
              <li>
                <Link href={`/${lang}/privacy`} className="underline">
                  {t.footer.privacy}
                </Link>
              </li>
            </ul>
            <p className="text-papel/80">
              {t.footer.mapCredit}. {t.footer.weatherCredit}
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
