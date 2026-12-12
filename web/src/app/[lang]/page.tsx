import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { hasLocale, owner, siteUrl } from "@/i18n/config";
import { pageMetadata } from "@/i18n/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang);
  return pageMetadata(lang, "", t.meta.landingTitle, t.meta.landingDescription);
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

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section aria-labelledby="titulo" className="grid gap-8 py-8 sm:py-14 md:grid-cols-[1.2fr_1fr] md:items-center">
        <div className="flex flex-col gap-5">
          <p className="chip w-fit bg-sun text-sm">{l.eyebrow}</p>
          <h1 id="titulo" className="text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl">
            {l.title}
          </h1>
          <p className="max-w-prose text-lg leading-relaxed">{l.lead}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/mapa" className="btn-primary text-lg">
              {l.ctaPrimary}
            </Link>
            <Link href={`/${lang}/login`} className="btn-ghost">
              {l.ctaSecondary}
            </Link>
          </div>
          <p className="font-hand text-xl text-muted">{l.ctaNote}</p>
        </div>

        {/* Ilustración de la cartilla: decorativa, el contenido ya está en el texto. */}
        <div aria-hidden="true" className="card rotate-[-2deg] bg-cream p-5 motion-reduce:rotate-0">
          <p className="font-hand text-2xl text-pine">Ceuta · Centro</p>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {[1, 1, 1, 1, 0].map((on, i) => (
              <span
                key={i}
                className={`grid aspect-square place-items-center rounded-full border-[2.5px] border-ink text-xl font-extrabold ${on ? "bg-aqua" : "border-dashed bg-white"}`}
              >
                {on ? "✓" : ""}
              </span>
            ))}
          </div>
          <p className="mt-3 text-sm font-bold">4 / 5</p>
        </div>
      </section>

      <section aria-labelledby="como" className="py-8">
        <h2 id="como" className="text-3xl font-extrabold">
          {l.howTitle}
        </h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-3">
          {l.steps.map((s, i) => (
            <li key={s.title} className="card p-5">
              <span aria-hidden="true" className="grid size-10 place-items-center rounded-full border-2 border-ink bg-sun font-extrabold">
                {i + 1}
              </span>
              <h3 className="mt-3 text-xl font-extrabold">{s.title}</h3>
              <p className="mt-1">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="niveles" className="py-8">
        <h2 id="niveles" className="text-3xl font-extrabold">
          {l.levelsTitle}
        </h2>
        <p className="mt-2 max-w-prose text-lg">{l.levelsLead}</p>
        <ol className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {l.levels.map((lv, i) => (
            <li
              key={lv.name}
              className={`rounded-2xl border-[2.5px] border-ink p-4 ${["bg-white", "bg-aqua", "bg-sun", "bg-[#FF8A5B]"][i]}`}
            >
              <h3 className="font-extrabold">{lv.name}</h3>
              <p className="mt-1 text-sm">{lv.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="principios" className="py-8">
        <h2 id="principios" className="text-3xl font-extrabold">
          {l.principlesTitle}
        </h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-3">
          {l.principles.map((p) => (
            <li key={p.title} className="card bg-sand p-5">
              <h3 className="text-lg font-extrabold">{p.title}</h3>
              <p className="mt-1">{p.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="destinos" className="card my-8 flex flex-col gap-3 bg-ink p-6 text-white">
        <h2 id="destinos" className="text-2xl font-extrabold">
          {l.citiesTitle}
        </h2>
        <p className="max-w-prose">{l.citiesText}</p>
        {owner.email.startsWith("[") ? (
          <p className="font-hand text-xl text-sun">{owner.email}</p>
        ) : (
          <a href={`mailto:${owner.email}`} className="btn-sun w-fit">
            {l.citiesCta}
          </a>
        )}
      </section>
    </>
  );
}
