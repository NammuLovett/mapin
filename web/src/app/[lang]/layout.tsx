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
  themeColor: "#FFF8EC",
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
          className="sr-only z-50 rounded-full bg-ink px-4 py-2 font-bold text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
        >
          {t.common.skipToContent}
        </a>
        <header className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4">
          <Link href={`/${lang}`} className="rounded-xl">
            <BrandLogo label={t.common.logoSlot} />
          </Link>
          <nav aria-label={t.common.brand} className="flex items-center gap-2">
            <LanguageSwitch
              lang={lang}
              label={t.common.languageLabel}
              otherName={t.common.otherLanguageName}
              otherShort={t.common.otherLanguageShort}
            />
            <Link href={`/${lang}/login`} className="btn-ghost min-h-11 px-4 text-sm">
              {t.common.login}
            </Link>
          </nav>
        </header>
        <main id="contenido" tabIndex={-1} className="mx-auto max-w-5xl px-4 pb-16 outline-none">
          {children}
        </main>
        <footer className="border-t-[2.5px] border-ink bg-white">
          <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-sm sm:flex-row sm:items-center sm:justify-between">
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              <li>
                <Link href={`/${lang}/legal`} className="underline underline-offset-4">
                  {t.footer.legal}
                </Link>
              </li>
              <li>
                <Link href={`/${lang}/privacy`} className="underline underline-offset-4">
                  {t.footer.privacy}
                </Link>
              </li>
            </ul>
            <p className="text-muted">
              {t.footer.mapCredit} · {t.footer.weatherCredit}
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
