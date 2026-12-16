"use client";

import Link from "next/link";
import { usePassport } from "./passport-provider";
import { Stamp, StampSlot } from "./stamp";
import { RegularsSection, SeriesSection, TimelineSection } from "./chronology";
import { shortName } from "@/lib/stamp-name";
import { useAppText } from "@/i18n/app";
import { isRoute } from "@/lib/route";

export function Cartilla() {
  const { catalog, progress, visited } = usePassport();
  const t = useAppText();
  const levels = [...catalog.levels].sort((a, b) => a.rank - b.rank);
  const hoods = progress.collections.filter((c) => c.collection.kind === "neighborhood");
  const routes = progress.collections.filter((c) => isRoute(c.collection));
  const retos = progress.collections.filter((c) => c.collection.kind !== "neighborhood" && !isRoute(c.collection));
  const hoodsDone = hoods.filter((h) => h.complete).length;
  const pct = progress.totalStamps ? Math.round((progress.stamps / progress.totalStamps) * 100) : 0;

  return (
    <main className="flex flex-col lg:px-10 lg:py-10">
      <div className="lg:mx-auto lg:grid lg:w-full lg:max-w-6xl lg:grid-cols-[360px_1fr] lg:items-start lg:gap-8">
        <div className="flex flex-col lg:sticky lg:top-10 lg:gap-5">
          <header className="bg-menta px-5 pt-6 pb-7 text-noche lg:rounded-2xl lg:bg-noche lg:px-7 lg:py-7 lg:text-white">
            <h1 className="slab text-[36px] leading-tight">{t.stamps.title} {catalog.city.name}</h1>
            <p className="mt-2 text-[17px] font-bold tabular-nums">
              {t.stamps.summary(hoodsDone, hoods.length, progress.stamps, progress.totalStamps)}
            </p>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-white lg:bg-white/15">
              <div className="h-full rounded-full bg-marca transition-[width] duration-500" style={{ width: `${pct}%` }} />
            </div>
          </header>

          <section aria-labelledby="niveles" className="px-5 pt-6 pb-7 lg:rounded-2xl lg:bg-white lg:px-7 lg:shadow-[0_12px_40px_-24px_rgb(41_50_65/0.5)]">
            <h2 id="niveles" className="text-[22px] font-black text-noche">
              {t.stamps.youAre} <span className="rounded-md bg-noche px-2 py-0.5 text-white">{progress.level.name}</span>
            </h2>
            <ol className="mt-4 flex flex-col gap-3">
              {levels.map((l) => {
                const state = l.rank < progress.level.rank ? "done" : l.rank === progress.level.rank ? "now" : "locked";
                return (
                  <li
                    key={l.rank}
                    className={`flex items-center gap-3 rounded-xl p-2.5 ${state === "now" ? "bg-menta" : ""}`}
                    aria-current={state === "now" ? "step" : undefined}
                  >
                    {state === "locked" ? (
                      <StampSlot label="" className="w-14 shrink-0 border-gris/40" />
                    ) : (
                      <Stamp ring="Mapin" center={l.name} seed={l.name + l.rank} className="w-14 shrink-0" />
                    )}
                    <span className="flex-1">
                      <span className={`block text-[16px] font-bold ${state === "locked" ? "text-gris" : "text-noche"}`}>
                        {l.name}
                        {state === "done" && <span className="ml-1.5 text-[13px] font-bold text-marca-texto">{t.stamps.achieved}</span>}
                      </span>
                      <span className="block text-[14px] leading-snug text-gris">{l.rule}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
            {progress.nextLevel && (
              <p className="mt-4 text-[15px] leading-snug text-noche">
                {t.stamps.whenReach} <strong>{progress.nextLevel.name}</strong>: {progress.nextLevel.unlocks.toLowerCase()}.
              </p>
            )}
          </section>
        </div>

        <div className="flex flex-col">
          <Group title={t.stamps.hoods} lead={t.stamps.hoodsLead} items={hoods} />
          {routes.length > 0 && <Group title={t.stamps.routes} lead={t.stamps.routesLead} items={routes} medal />}
          {retos.length > 0 && <Group title={t.stamps.challenges} lead={t.stamps.challengesLead} items={retos} />}
          <SeriesSection />
          <RegularsSection />
          <TimelineSection />
        </div>
      </div>
    </main>
  );

  function Group({
    title,
    lead,
    items,
    medal = false,
  }: {
    title: string;
    lead: string;
    items: typeof progress.collections;
    /** Rutas: sello especial al completarla. */
    medal?: boolean;
  }) {
    return (
      <section className="px-5 pt-6 lg:px-0 lg:pt-0 lg:pb-8" aria-label={title}>
        <h2 className="text-[26px] font-black text-noche">{title}</h2>
        <p className="text-[15px] text-gris">{lead}</p>
        <div className="mt-2 flex flex-col">
          {items.map(({ collection, done, total, complete }) => (
            <section
              key={collection.slug}
              aria-labelledby={`col-${collection.slug}`}
              className="border-b border-gris-claro py-6 last:border-0 lg:mt-4 lg:rounded-2xl lg:border-0 lg:bg-white lg:px-6 lg:shadow-[0_12px_40px_-24px_rgb(41_50_65/0.5)]"
            >
              <div className={`flex justify-between gap-3 ${medal ? "items-center" : "items-baseline"}`}>
                {medal &&
                  (complete ? (
                    <Stamp
                      ring={t.stamps.routeRing}
                      center={collection.name.replace(/^Ruta (de (la |las |los )?)?/i, "").replace(/ route$/i, "")}
                      seed={"ruta-" + collection.slug}
                      className="w-20 shrink-0"
                    />
                  ) : (
                    <StampSlot label="" className="w-20 shrink-0" />
                  ))}
                <h3 id={`col-${collection.slug}`} className="flex-1 text-[21px] leading-tight font-extrabold text-noche">
                  {collection.name}
                </h3>
                <span
                  className={`shrink-0 rounded-md px-3 py-1 text-[14px] font-bold tabular-nums ${complete ? "bg-marca-boton text-white" : "bg-menta text-marca-texto"}`}
                >
                  {complete ? t.stamps.complete : t.stamps.of(done, total)}
                </span>
              </div>
              <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-6">
                {collection.places.map((slug) => {
                  const p = catalog.places.find((x) => x.slug === slug);
                  const name = p?.name ?? slug;
                  const on = visited.has(slug);
                  return (
                    <li key={slug}>
                      <Link
                        href={p?.location ? `/mapa?lugar=${slug}` : `/lugar/${slug}`}
                        aria-label={`${shortName(name, slug)}${shortName(name, slug) === name ? "" : ` (${name})`}: ${on ? t.stamps.stamped : t.stamps.toStamp}`}
                        className="block rounded-full transition-transform duration-150 hover:-rotate-3 hover:scale-[1.04]"
                      >
                        {on ? (
                          <Stamp ring={ringFor(name, slug, catalog.city.name)} center={shortName(name, slug)} seed={slug} className="w-full" />
                        ) : (
                          <StampSlot label={shortName(name, slug)} className="w-full text-[15px]" />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </section>
    );
  }
}

/** El borde del sello lleva el tipo de sitio cuando el centro solo tiene el nombre. */
function ringFor(name: string, slug: string, city: string) {
  const short = shortName(name, slug);
  if (short === name || name.startsWith(short)) return city;
  const kind = name.split(/\s+/)[0];
  return /^(Tómate|Cómete|Prueba)$/i.test(kind) ? city : `${kind} ★ ${city}`;
}
