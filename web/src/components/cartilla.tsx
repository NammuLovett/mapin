"use client";

import Link from "next/link";
import { usePassport } from "./passport-provider";
import { Stamp, StampSlot } from "./stamp";
import { shortName } from "@/lib/stamp-name";

export function Cartilla() {
  const { catalog, progress, visited } = usePassport();
  const levels = [...catalog.levels].sort((a, b) => a.rank - b.rank);

  return (
    <main className="flex flex-col">
      <header className="bg-cartel px-5 pt-6 pb-8 text-tinta">
        <div className="-mx-5 -mt-6 mb-2">
        </div>
        <h1 className="slab text-[40px]">Mi cartilla de {catalog.city.name}</h1>
        <p className="mt-2 text-[17px]">
          {progress.stamps} de {progress.totalStamps} sellos. {progress.completedCollections}{" "}
          {progress.completedCollections === 1 ? "colección completa" : "colecciones completas"}.
        </p>
      </header>

      <section aria-labelledby="niveles" className="bg-cartel-claro px-5 pt-6 pb-7">
        <h2 id="niveles" className="slab text-[30px]">
          Eres {progress.level.name}
        </h2>
        <ol className="mt-4 grid grid-cols-4 items-start gap-2">
          {levels.map((l) => {
            const state = l.rank < progress.level.rank ? "done" : l.rank === progress.level.rank ? "now" : "locked";
            return (
              <li key={l.rank} className="flex flex-col items-center gap-1.5 text-center">
                {state === "locked" ? (
                  <StampSlot label="" className="w-full max-w-[72px] border-tinta/30" />
                ) : (
                  <Stamp ring="Mapin" center={l.name} seed={l.name + l.rank} className="w-full max-w-[72px]" />
                )}
                <span
                  className={`rounded-full px-2 py-0.5 text-[12px] leading-tight font-bold hyphens-auto ${state === "now" ? "bg-rosa" : ""}`}
                >
                  {l.name}
                </span>
                <span className="sr-only">
                  {state === "done" ? "conseguido" : state === "now" ? "tu nivel" : "por conseguir"}. {l.rule}
                </span>
              </li>
            );
          })}
        </ol>
        {progress.nextLevel && (
          <p className="mt-4 text-[16px] leading-snug">
            Siguiente: <strong>{progress.nextLevel.name}</strong>. {progress.nextLevel.unlocks}.
          </p>
        )}
      </section>

      {progress.collections.map(({ collection, done, total, complete }) => (
        <section
          key={collection.slug}
          aria-labelledby={`col-${collection.slug}`}
          className="border-b-2 border-dashed border-tinta/15 px-5 py-6 last:border-0"
        >
          <div className="flex items-baseline justify-between gap-3">
            <h2 id={`col-${collection.slug}`} className="text-[22px] leading-tight font-extrabold">
              {collection.name}
            </h2>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-[14px] font-bold tabular-nums ${complete ? "bg-rosa text-papel" : "bg-cartel-claro"}`}
            >
              {complete ? "¡Completo!" : `${done} de ${total}`}
            </span>
          </div>
          <ul className="mt-4 grid grid-cols-3 gap-3">
            {collection.places.map((slug) => {
              const p = catalog.places.find((x) => x.slug === slug);
              const name = p?.name ?? slug;
              const on = visited.has(slug);
              return (
                <li key={slug}>
                  <Link
                    href={p?.location ? `/mapa?lugar=${slug}` : `/lugar/${slug}`}
                    aria-label={`${name}: ${on ? "sellado" : "por sellar"}`}
                    className="block rounded-full"
                  >
                    {on ? (
                      <Stamp ring={ringFor(name, catalog.city.name)} center={shortName(name)} seed={slug} className="w-full" />
                    ) : (
                      <StampSlot label={shortName(name)} className="w-full text-[15px]" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </main>
  );
}

/** El borde del sello lleva el tipo de sitio cuando el centro solo tiene el nombre. */
function ringFor(name: string, city: string) {
  const short = shortName(name);
  if (short === name || name.startsWith(short)) return city;
  const kind = name.split(/\s+/)[0];
  return /^(Tómate|Cómete|Prueba)$/i.test(kind) ? city : `${kind} ★ ${city}`;
}
