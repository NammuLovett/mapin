"use client";

import { useAppLang, useAppText } from "@/i18n/app";
import { CITY_TZ } from "@/lib/agenda";
import type { Place } from "@/lib/types";
import { canRevisit, favourite, seriesProgress, visitsTo } from "@/lib/visits";
import { usePassport } from "./passport-provider";
import { Stamp, StampSlot } from "./stamp";

/** Fecha en Ceuta: «3 dic 2026». */
export function formatDay(iso: string, lang: "es" | "en") {
  return new Intl.DateTimeFormat(lang === "es" ? "es-ES" : "en-GB", {
    timeZone: CITY_TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
  })
    .format(new Date(iso))
    .replaceAll(".", "");
}

/**
 * Lo tuyo con este sitio: cuántas veces has venido (con el historial de fechas) o,
 * en los eventos que se repiten, la fila de años con tu racha.
 */
export function PlaceVisits({ place }: { place: Place }) {
  const { catalog, checkIns, visits, visited } = usePassport();
  const t = useAppText();
  const [lang] = useAppLang();

  if (place.kind === "event" && place.series) {
    const s = seriesProgress(catalog, checkIns).find((x) => x.series === place.series);
    if (!s || !s.stampedYears.length) return null;
    return (
      <section aria-labelledby={`ed-${place.slug}`} className="rounded-xl bg-menta px-4 py-3.5">
        <div className="flex items-center justify-between gap-3">
          <h2 id={`ed-${place.slug}`} className="text-[15px] font-bold text-noche">{t.visits.yearsTitle}</h2>
          {s.streak >= 2 && <StreakBadge n={s.streak} />}
        </div>
        <YearsRow editions={s.editions} />
      </section>
    );
  }

  if (!visited.has(place.slug) || !canRevisit(place)) return null;
  const list = visitsTo(visits, place.slug);
  const count = Math.max(list.length, 1);
  const first = checkIns.find((c) => c.place === place.slug)?.at ?? list[list.length - 1]?.at;
  const fav = favourite(catalog, visits)?.place.slug === place.slug;
  const recent = list.slice(0, 5);

  return (
    <section aria-labelledby={`vis-${place.slug}`} className="rounded-xl bg-menta px-4 py-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`vis-${place.slug}`} className="text-[16px] leading-snug font-bold text-noche">
          {t.visits.count(count, catalog.places.find((p) => p.slug === place.slug)?.name ?? place.name)}
        </h2>
        {fav && (
          <span className="inline-flex items-center gap-1 rounded-md bg-marca-boton px-2.5 py-1 text-[13px] font-bold text-white">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21Z" />
            </svg>
            {t.visits.favourite}
          </span>
        )}
      </div>
      {first && <p className="mt-1 text-[14px] text-gris">{t.visits.first(formatDay(first, lang))}</p>}
      {list.length > 1 && (
        <details className="group mt-2">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-[14px] font-bold text-marca-texto [&::-webkit-details-marker]:hidden">
            {list.length > recent.length ? t.visits.more(list.length) : t.visits.history}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </summary>
          <ol className="flex flex-col gap-1 pb-1 text-[14px] text-noche tabular-nums">
            {list.map((v, i) => (
              <li key={v.at} className="flex justify-between gap-3 border-b border-white py-1 last:border-0">
                <span>{formatDay(v.at, lang)}</span>
                <span className="text-gris">{i === list.length - 1 ? t.visits.firstStamp : t.visits.visitN(list.length - i)}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}

export function StreakBadge({ n }: { n: number }) {
  const t = useAppText();
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-noche px-2.5 py-1 text-[13px] font-bold text-white">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.6 1.2 2.5 2 2.5 0-3 1-5.5 1-8Z" />
      </svg>
      {t.visits.streak(n)}
    </span>
  );
}

/** Fila de años: un sello por edición conseguida y un hueco por las que faltan. */
export function YearsRow({ editions }: { editions: { year: number; place: Place; stamped: boolean }[] }) {
  const t = useAppText();
  return (
    <ul className="mt-3 flex flex-wrap gap-3">
      {editions.map((e) => (
        <li key={e.place.slug} className="w-[72px]">
          <span className="sr-only">{e.stamped ? t.visits.stampedYear(e.year) : t.visits.pendingYear(e.year)}</span>
          {e.stamped ? (
            <Stamp ring={e.place.name} center={String(e.year)} seed={e.place.slug} className="w-full" />
          ) : (
            <StampSlot label={String(e.year)} className="w-full text-[15px]" />
          )}
        </li>
      ))}
    </ul>
  );
}
