"use client";

import Link from "next/link";
import { usePassport } from "./passport-provider";

export function Cartilla() {
  const { catalog, progress, visited } = usePassport();
  const levels = [...catalog.levels].sort((a, b) => a.rank - b.rank);

  return (
    <main className="flex flex-col gap-4 px-4 pt-5">
      <header>
        <h1 className="text-3xl font-extrabold">Mi cartilla de {catalog.city.name}</h1>
        <p className="mt-1 font-hand text-xl text-muted">
          {progress.stamps} de {progress.totalStamps} sellos · {progress.completedCollections}{" "}
          {progress.completedCollections === 1 ? "colección completa" : "colecciones completas"}
        </p>
      </header>

      <section aria-labelledby="niveles" className="card p-4">
        <h2 id="niveles" className="font-extrabold">
          Tu nivel: {progress.level.name}
        </h2>
        <ol className="mt-3 grid grid-cols-4 gap-2">
          {levels.map((l) => {
            const state = l.rank < progress.level.rank ? "done" : l.rank === progress.level.rank ? "now" : "locked";
            const bg = state === "now" ? "bg-sun" : state === "done" ? "bg-aqua" : "bg-[#F1EDE4]";
            return (
              <li key={l.rank} className={`rounded-xl border-2 border-ink p-2 text-center ${bg}`}>
                <p className="text-[11px] font-extrabold leading-tight [overflow-wrap:anywhere]">{l.name}</p>
                <p className="mt-1 text-[11px] leading-tight text-muted">{l.rule}</p>
              </li>
            );
          })}
        </ol>
        {progress.nextLevel && (
          <p className="mt-3 text-sm">
            Siguiente: <strong>{progress.nextLevel.name}</strong>. {progress.nextLevel.unlocks}.
          </p>
        )}
      </section>

      {progress.collections.map(({ collection, done, total, complete }) => (
        <section key={collection.slug} className="card p-4" aria-label={collection.name}>
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold">{collection.name}</h2>
            <span className={`chip ${complete ? "bg-aqua" : ""}`}>{complete ? "¡Completo!" : `${done} de ${total}`}</span>
          </div>
          <ul className="mt-3 flex flex-wrap gap-2">
            {collection.places.map((slug) => {
              const p = catalog.places.find((x) => x.slug === slug);
              const on = visited.has(slug);
              return (
                <li key={slug}>
                  <Link
                    href={p?.location ? `/mapa?lugar=${slug}` : `/lugar/${slug}`}
                    title={p?.name}
                    aria-label={`${p?.name ?? slug}: ${on ? "sellado" : "pendiente"}`}
                    className="grid size-11 place-items-center rounded-full border-[2.5px] border-ink text-lg font-extrabold"
                    style={{ background: on ? collection.color : "#fff", borderStyle: on ? "solid" : "dashed" }}
                  >
                    {on ? "✓" : ""}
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
