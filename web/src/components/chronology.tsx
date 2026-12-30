"use client";

import Link from "next/link";
import { useState } from "react";
import { useAppLang, useAppText } from "@/i18n/app";
import { CITY_TZ } from "@/lib/agenda";
import { shortName } from "@/lib/stamp-name";
import { cityYear, favourite, regulars, seriesProgress, timeline, yearSummary } from "@/lib/visits";
import { usePassport } from "./passport-provider";
import { formatDay, StreakBadge, YearsRow } from "./place-visits";
import { Stamp } from "./stamp";

/** Entradas de la cronología que se ven antes de «Ver toda». */
const TIMELINE_PREVIEW = 8;

const card =
  "border-b border-gris-claro py-6 last:border-0 lg:mt-4 lg:rounded-2xl lg:border-0 lg:bg-white lg:px-6 lg:shadow-[0_12px_40px_-24px_rgb(41_50_65/0.5)]";

/** Eventos que se repiten: la fila de años de cada uno, con la racha. Solo los que ya tienes. */
export function SeriesSection() {
  const { catalog, checkIns } = usePassport();
  const t = useAppText();
  const series = seriesProgress(catalog, checkIns).filter((s) => s.stampedYears.length);
  if (!series.length) return null;
  return (
    <section className="px-5 pt-6 lg:px-0 lg:pt-0 lg:pb-8" aria-labelledby="cada-ano">
      <h2 id="cada-ano" className="text-[26px] font-black text-noche">{t.visits.seriesTitle}</h2>
      <p className="text-[15px] text-gris">{t.visits.seriesLead}</p>
      <div className="mt-2 flex flex-col">
        {series.map((s) => (
          <section key={s.series} aria-labelledby={`serie-${s.series}`} className={card}>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h3 id={`serie-${s.series}`} className="text-[21px] leading-tight font-extrabold text-noche">{s.name}</h3>
              {s.streak >= 2 && <StreakBadge n={s.streak} />}
            </div>
            <YearsRow editions={s.editions} />
          </section>
        ))}
      </div>
    </section>
  );
}

/** Tus sitios de siempre: los que has visitado más de una vez, con el contador. */
export function RegularsSection() {
  const { catalog, visits } = usePassport();
  const t = useAppText();
  const list = regulars(catalog, visits);
  if (!list.length) return null;
  const fav = favourite(catalog, visits)?.place.slug;
  return (
    <section className="px-5 pt-6 lg:px-0 lg:pt-0 lg:pb-8" aria-labelledby="de-siempre">
      <h2 id="de-siempre" className="text-[26px] font-black text-noche">{t.visits.regularsTitle}</h2>
      <p className="text-[15px] text-gris">{t.visits.regularsLead}</p>
      <ul className="mt-2 flex flex-col lg:mt-4 lg:gap-3">
        {list.map(({ place, count }) => (
          <li key={place.slug}>
            <Link
              href={`/mapa?lugar=${place.slug}`}
              className="flex min-h-11 items-center gap-4 border-b border-gris-claro py-3 transition-colors duration-150 hover:bg-menta lg:rounded-2xl lg:border-0 lg:bg-white lg:px-5 lg:shadow-[0_12px_40px_-24px_rgb(41_50_65/0.5)]"
            >
              <Stamp ring={catalog.city.name} center={shortName(place.name, place.slug)} seed={place.slug} className="w-14 shrink-0" />
              <span className="flex-1">
                <span className="block text-[17px] leading-tight font-bold text-noche">{place.name}</span>
                {place.slug === fav && <span className="block text-[14px] font-bold text-marca-texto">{t.visits.favourite}</span>}
              </span>
              <span className="shrink-0 rounded-md bg-menta px-3 py-1 text-[14px] font-bold text-marca-texto tabular-nums">
                {t.visits.times(count)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Tu cronología: todo lo sellado y cada vuelta, agrupado por meses. Base del futuro «Mi año en Ceuta». */
export function TimelineSection() {
  const { catalog, checkIns, visits } = usePassport();
  const t = useAppText();
  const [lang] = useAppLang();
  const [all, setAll] = useState(false);
  const full = timeline(catalog, checkIns, visits);
  const entries = all ? full : full.slice(0, TIMELINE_PREVIEW);
  const month = (iso: string) =>
    new Intl.DateTimeFormat(lang === "es" ? "es-ES" : "en-GB", { timeZone: CITY_TZ, month: "long", year: "numeric" }).format(
      new Date(iso),
    );
  const groups: { label: string; items: typeof entries }[] = [];
  for (const e of entries) {
    const label = month(e.at);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.items.push(e);
    else groups.push({ label, items: [e] });
  }
  const summary = full.length ? yearSummary(catalog, checkIns, visits, cityYear(full[0].at)) : null;

  return (
    <section className="px-5 pt-6 pb-8 lg:px-0 lg:pt-0" aria-labelledby="cronologia">
      <h2 id="cronologia" className="text-[26px] font-black text-noche">{t.visits.timelineTitle}</h2>
      <p className="text-[15px] text-gris">{t.visits.timelineLead}</p>
      {!entries.length ? (
        <p className="mt-4 rounded-xl bg-menta px-4 py-3 text-[15px] text-noche">{t.visits.timelineEmpty}</p>
      ) : (
        <div className="mt-4 lg:rounded-2xl lg:bg-white lg:px-6 lg:py-5 lg:shadow-[0_12px_40px_-24px_rgb(41_50_65/0.5)]">
          {summary && (
            <p className="rounded-xl bg-menta px-4 py-3 text-[16px] font-bold text-noche">
              {t.visits.yearSummary(summary.year, summary.stamps, summary.visits)}
            </p>
          )}
          {groups.map((g) => (
            <section key={g.label} aria-label={g.label} className="mt-5">
              <h3 className="text-[14px] font-bold tracking-wide text-gris uppercase">{g.label}</h3>
              <ol className="mt-2 flex flex-col border-l-2 border-menta pl-4">
                {g.items.map((e) => (
                  <li key={`${e.type}-${e.place.slug}-${e.at}`} className="relative py-2">
                    <span
                      aria-hidden="true"
                      className={`absolute top-[15px] -left-[23px] size-3 rounded-full border-2 border-white ${e.type === "visit" ? "bg-gris-claro" : "bg-marca"}`}
                    />
                    <span className="block text-[16px] leading-snug font-bold text-noche">{e.place.name}</span>
                    <span className="block text-[14px] text-gris tabular-nums">
                      {formatDay(e.at, lang)} ·{" "}
                      {e.type === "first" ? t.visits.firstStamp : e.type === "visit" ? t.visits.visitN(e.n) : t.visits.edition(e.year)}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
          {full.length > TIMELINE_PREVIEW && (
            <button type="button" className="btn-outline mt-4 w-full" onClick={() => setAll((x) => !x)} aria-expanded={all}>
              {all ? t.visits.timelineLess : t.visits.timelineAll(full.length)}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
