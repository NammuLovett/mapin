import type { Metadata } from "next";
import { notFound } from "next/navigation";
import dynamic from "next/dynamic";
import { Hero } from "@/components/landing/hero";
import { PauseMotionButton } from "@/components/landing/calm";

// Lo que queda por debajo del primer pantallazo va en trozos aparte para no frenar la portada.
const Popular = dynamic(() => import("@/components/landing/popular").then((m) => m.Popular));
const About = dynamic(() => import("@/components/landing/about").then((m) => m.About));
const Levels = dynamic(() => import("@/components/landing/levels").then((m) => m.Levels));
import { getDictionary } from "@/i18n";
import { hasLocale, owner, siteUrl } from "@/i18n/config";
import { pageMetadata } from "@/i18n/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang);
  return pageMetadata(lang, "", t.meta.landingTitle, t.meta.landingDescription);
}

/**
 * Portada: estructura de la landing de Figma de Nammu (portada, sitios populares, sobre nosotros,
 * bloque oscuro final y pie), con los niveles del juego como momento de scroll.
 */
export default async function LandingPage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const l = t.landing;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Mapin Ceuta",
    url: `${siteUrl}/${lang}`,
    inLanguage: lang,
    applicationCategory: "TravelApplication",
    operatingSystem: "Web",
    description: t.meta.landingDescription,
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
    spatialCoverage: { "@type": "City", name: "Ceuta" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PauseMotionButton t={l} />
      <Hero t={l} lang={lang} />
      <Popular t={l} />
      <About t={l} />
      <Levels t={l} />

      <section aria-labelledby="cierre" className="bg-white px-5 pt-10 pb-24 sm:px-8">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[28px] bg-noche px-6 py-14 text-white sm:px-14 sm:py-20">
          <div aria-hidden="true" className="absolute -top-24 -right-24 size-80 rounded-full bg-marca/30 blur-3xl" />
          <div aria-hidden="true" className="absolute -bottom-32 left-1/3 size-72 rounded-full bg-marca/20 blur-3xl" />
          <h2 id="cierre" className="relative max-w-[20ch] text-[32px] leading-[1.08] font-black tracking-tight sm:text-[46px]">
            {l.closeTitle}
          </h2>
          <p className="relative mt-5 max-w-[56ch] text-[18px] leading-relaxed text-white/80">{l.closeText}</p>
          <div className="relative mt-8">
            {owner.email.startsWith("[") ? (
              <p className="inline-flex rounded-md bg-white/10 px-4 py-2 text-[15px]">{owner.email}</p>
            ) : (
              <a href={`mailto:${owner.email}`} className="btn min-h-12 bg-white px-7 text-noche hover:bg-menta">
                {l.closeCta}
              </a>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
