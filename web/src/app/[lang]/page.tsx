import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StampDemo } from "@/components/site/stamp-demo";
import { Stamp } from "@/components/stamp";
import { getDictionary } from "@/i18n";
import { hasLocale, owner, siteUrl } from "@/i18n/config";
import { pageMetadata } from "@/i18n/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang);
  return pageMetadata(lang, "", t.meta.landingTitle, t.meta.landingDescription);
}

const wrap = "mx-auto w-full max-w-6xl px-5 sm:px-8";

/** Flecha dibujada a mano para las notas al margen. */
function HandArrow({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 40" fill="none" aria-hidden="true" className={className}>
      <path
        d="M60 6C44 4 22 8 10 30"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path d="M4 22l6 10 10-5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className="mt-1 size-8 shrink-0 text-estrecho">
      <path d="M5 17c3 2 6 5 8 9 4-9 9-15 15-20" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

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

  const stampSizes = ["max-w-20", "max-w-24", "max-w-28", "max-w-32"];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Portada: campo azul con la cartilla que se puede sellar. */}
      <section aria-labelledby="titulo" className="riso-field on-blue overflow-hidden text-papel">
        <div className={`${wrap} grid gap-10 pt-6 pb-14 md:grid-cols-[1.1fr_1fr] md:items-center md:gap-14 md:pt-12 md:pb-24`}>
          <div className="flex flex-col gap-6">
            <h1 id="titulo" className="display text-[clamp(3.4rem,15vw,6rem)]">
              {l.title}
            </h1>
            <p className="max-w-[34ch] text-[19px] leading-relaxed">{l.lead}</p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href="/mapa" className="btn-yellow min-h-14 text-lg">
                {l.ctaPrimary}
              </Link>
              <Link href={`/${lang}/login`} className="btn-outline text-papel">
                {l.ctaSecondary}
              </Link>
            </div>
            <p className="flex items-center gap-2 font-hand text-2xl text-subrayado">
              <HandArrow className="h-7 w-11 -scale-y-100 rotate-[200deg]" />
              {l.ctaNote}
            </p>
          </div>
          <StampDemo t={l.demo} />
        </div>
      </section>

      {/* Cómo se juega: tres paradas unidas por una ruta discontinua (es una secuencia real). */}
      <section aria-labelledby="como" className="py-16 md:py-24">
        <div className={wrap}>
          <h2 id="como" className="display text-[clamp(2.4rem,9vw,3.5rem)]">
            {l.howTitle}
          </h2>
          <ol className="relative mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
            <span
              aria-hidden="true"
              className="absolute top-6 bottom-6 left-[23px] border-l-[3px] border-dashed border-estrecho/50 md:top-[23px] md:right-10 md:bottom-auto md:left-6 md:border-t-[3px] md:border-l-0"
            />
            {l.steps.map((s, i) => (
              <li key={s.title} className="relative grid grid-cols-[48px_1fr] gap-4 md:grid-cols-1">
                <span
                  aria-hidden="true"
                  className="display grid size-12 place-items-center rounded-full border-[3px] border-estrecho bg-papel text-2xl text-estrecho"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-[22px] leading-tight font-extrabold">{s.title}</h3>
                  <p className="mt-2 max-w-[38ch] text-[17px] leading-relaxed">{s.text}</p>
                  <p aria-hidden="true" className="mt-2 inline-block -rotate-2 font-hand text-xl text-sello-texto">
                    {l.stepNotes[i]}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Niveles: los sellos crecen a medida que subes. */}
      <section aria-labelledby="niveles" className="bg-marea py-16 md:py-24">
        <div className={wrap}>
          <h2 id="niveles" className="display max-w-[16ch] text-[clamp(2.4rem,9vw,3.5rem)]">
            {l.levelsTitle}
          </h2>
          <p className="mt-4 max-w-[52ch] text-[17px] leading-relaxed">{l.levelsLead}</p>
          <ol className="mt-10 grid grid-cols-2 items-end gap-x-5 gap-y-10 md:grid-cols-4">
            {l.levels.map((lv, i) => (
              <li key={lv.name} className="flex flex-col gap-3">
                <div className="flex h-32 items-end">
                  <Stamp ring="Mapin" center={lv.name} seed={lv.name + i} className={`w-full ${stampSizes[i]}`} />
                </div>
                <h3 className="text-xl leading-tight font-extrabold">{lv.name}</h3>
                <p className="text-[16px] leading-snug text-niebla">{lv.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Reglas de la casa: lista de verdad, sin tarjetas. */}
      <section aria-labelledby="principios" className="py-16 md:py-24">
        <div className={`${wrap} grid gap-8 md:grid-cols-[1fr_1.6fr]`}>
          <h2 id="principios" className="display text-[clamp(2.4rem,9vw,3.5rem)]">
            {l.principlesTitle}
          </h2>
          <ul className="flex flex-col">
            {l.principles.map((p) => (
              <li key={p.title} className="flex gap-4 border-t-2 border-dashed border-tinta/25 py-6 last:border-b-2">
                <Check />
                <div>
                  <h3 className="text-[22px] leading-tight font-extrabold">{p.title}</h3>
                  <p className="mt-2 max-w-[48ch] text-[17px] leading-relaxed">{p.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Cierre: para destinos. */}
      <section aria-labelledby="destinos" className="riso-field on-blue text-papel">
        <div className={`${wrap} flex flex-col gap-5 py-16 md:py-20`}>
          <h2 id="destinos" className="display max-w-[14ch] text-[clamp(2.4rem,9vw,3.5rem)]">
            {l.citiesTitle}
          </h2>
          <p className="max-w-[52ch] text-[18px] leading-relaxed">{l.citiesText}</p>
          {owner.email.startsWith("[") ? (
            <p className="w-fit rounded-full bg-papel/15 px-4 py-2 font-semibold">{owner.email}</p>
          ) : (
            <a href={`mailto:${owner.email}`} className="btn-yellow w-fit">
              {l.citiesCta}
            </a>
          )}
          <p className="-rotate-1 font-hand text-2xl text-subrayado">{l.nextCity}</p>
        </div>
      </section>
    </>
  );
}
