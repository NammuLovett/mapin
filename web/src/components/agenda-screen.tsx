"use client";

import { agenda, monthKey } from "@/lib/agenda";
import { useAppLang, useAppText } from "@/i18n/app";
import { usePassport } from "./passport-provider";
import { EventRow, useNow } from "./events-week";

/** Agenda completa: lo que está en marcha arriba y después todo lo que viene, por meses. */
export function Agenda() {
  const { catalog, visited } = usePassport();
  const t = useAppText();
  const [lang] = useAppLang();
  const now = useNow();
  const items = now ? agenda(catalog.places, now) : [];
  const live = items.filter((x) => x.state === "live");
  const next = items.filter((x) => x.state !== "live");
  const months = new Map<string, typeof next>();
  for (const x of next) {
    const k = monthKey(x.place.startsAt!, lang);
    months.set(k, [...(months.get(k) ?? []), x]);
  }

  return (
    <main className="flex flex-col pb-28 lg:px-10 lg:py-10 lg:pb-10">
      <div className="lg:mx-auto lg:w-full lg:max-w-3xl">
        <header className="bg-menta px-5 pt-6 pb-7 text-noche lg:rounded-2xl lg:px-8 lg:py-8">
          <h1 className="slab text-[36px] leading-tight">{t.events.agendaTitle(catalog.city.name)}</h1>
          <p className="mt-2 text-[17px] leading-snug">{t.events.agendaLead}</p>
        </header>
        <div className="flex flex-col gap-7 px-5 pt-6 lg:px-0">
          {now && items.length === 0 && <p className="text-[17px] text-gris">{t.events.empty}</p>}
          {live.length > 0 && (
            <section aria-labelledby="en-marcha">
              <h2 id="en-marcha" className="text-[21px] font-black text-noche">
                {t.events.live}
              </h2>
              <ul className="mt-1 flex flex-col">
                {live.map((item) => (
                  <EventRow
                    key={item.place.slug}
                    item={item}
                    now={now!}
                    visited={visited.has(item.place.slug)}
                    href={`/mapa?lugar=${item.place.slug}`}
                  />
                ))}
              </ul>
            </section>
          )}
          {[...months].map(([month, list]) => (
            <section key={month} aria-label={month}>
              <h2 className="text-[21px] font-black text-noche first-letter:uppercase">{month}</h2>
              <ul className="mt-1 flex flex-col">
                {list.map((item) => (
                  <EventRow
                    key={item.place.slug}
                    item={item}
                    now={now!}
                    visited={visited.has(item.place.slug)}
                    href={`/mapa?lugar=${item.place.slug}`}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
