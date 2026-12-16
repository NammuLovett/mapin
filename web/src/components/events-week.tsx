"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CITY_TZ, eventState, formatEventDates, thisWeek, type AgendaItem } from "@/lib/agenda";
import { useAppLang, useAppText } from "@/i18n/app";
import type { Place } from "@/lib/types";

/** Día y mes de inicio en hora de Ceuta, para la ficha de calendario. */
function dayParts(iso: string, lang: "es" | "en") {
  const d = new Date(iso);
  const locale = lang === "es" ? "es-ES" : "en-GB";
  return {
    day: new Intl.DateTimeFormat(locale, { timeZone: CITY_TZ, day: "numeric" }).format(d),
    month: new Intl.DateTimeFormat(locale, { timeZone: CITY_TZ, month: "short" }).format(d).replace(".", ""),
  };
}

/** Una fila de la agenda: hoja de calendario, nombre, sitio y hora. */
export function EventRow({
  item,
  now,
  visited,
  onSelect,
  href,
}: {
  item: AgendaItem;
  now: Date;
  visited: boolean;
  onSelect?: (slug: string) => void;
  href?: string;
}) {
  const t = useAppText();
  const [lang] = useAppLang();
  const { place, state } = item;
  const live = state === "live";
  const { day, month } = dayParts(live ? now.toISOString() : place.startsAt!, lang);
  const when = formatEventDates(place, lang, now, t.events.until);
  const body = (
    <>
      <span
        aria-hidden="true"
        className={`flex size-12 shrink-0 flex-col items-center justify-center rounded-md leading-none ${live ? "bg-marca-boton text-white" : "bg-menta text-noche"}`}
      >
        <span className="text-[19px] font-black tabular-nums">{day}</span>
        <span className="mt-0.5 text-[11px] font-bold uppercase">{month}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-[17px] leading-tight font-bold text-noche">{place.name}</span>
          {live && (
            <span className="rounded-full bg-menta px-2 py-0.5 text-[12px] font-bold text-marca-texto">{t.events.live}</span>
          )}
        </span>
        <span className="mt-0.5 block text-[14px] leading-snug text-gris">
          {visited ? t.map.stamped : `${when}${place.hours ? ` · ${place.hours}` : ""} · ${place.venue ?? ""}`}
        </span>
      </span>
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="shrink-0 text-gris"
      >
        <path d="m9 5 7 7-7 7" />
      </svg>
    </>
  );
  const cls = "flex min-h-16 w-full items-center gap-3 rounded-md py-3 text-left hover:bg-menta/60";
  return (
    <li className="border-b border-gris-claro last:border-0">
      {href ? (
        <Link href={href} className={cls}>
          {body}
        </Link>
      ) : (
        <button type="button" className={cls} onClick={() => onSelect?.(place.slug)}>
          {body}
        </button>
      )}
    </li>
  );
}

/** «Esta semana en Ceuta»: en el panel del mapa, lo que está en marcha y lo de los próximos 7 días. */
export function EventsWeek({
  places,
  city,
  now,
  visited,
  onSelect,
}: {
  places: Place[];
  city: string;
  now: Date | undefined;
  visited: Set<string>;
  onSelect: (slug: string) => void;
}) {
  const t = useAppText();
  if (!now) return null;
  const items = thisWeek(places, now);
  return (
    <section aria-labelledby="semana">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="semana" className="text-[21px] font-black text-noche">
          {t.events.weekTitle(city)}
        </h2>
        <Link href="/agenda" className="shrink-0 text-[14px] font-bold text-marca-texto underline">
          {t.events.all}
        </Link>
      </div>
      {items.length ? (
        <>
          <p className="mt-0.5 text-[14px] text-gris">{t.events.weekLead}</p>
          <ul className="mt-1 flex flex-col">
            {items.slice(0, 4).map((item) => (
              <EventRow
                key={item.place.slug}
                item={item}
                now={now}
                visited={visited.has(item.place.slug)}
                onSelect={onSelect}
              />
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-1 text-[15px] text-gris">{t.events.none}</p>
      )}
    </section>
  );
}

/** Cuándo, a qué hora y dónde de un evento, y si se puede sellar ahora. */
export function EventFacts({ place }: { place: Place }) {
  const t = useAppText();
  const [lang] = useAppLang();
  const now = useNow();
  if (place.kind !== "event" || !place.startsAt) return null;
  const state = now ? eventState(place, now) : null;
  const when = now ? formatEventDates(place, lang, now, t.events.until) : "";
  const rows = [
    { k: t.events.when, v: when },
    { k: t.events.hours, v: place.hours },
    { k: t.events.where, v: place.venue },
  ].filter((r) => r.v);
  return (
    <section className="rounded-xl bg-menta px-4 py-3.5 text-noche" aria-label={t.events.eventStamp}>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-[15px] font-black">{t.events.eventStamp}</h2>
        {state === "live" && (
          <span className="rounded-full bg-marca-boton px-2 py-0.5 text-[12px] font-bold text-white">{t.events.live}</span>
        )}
      </div>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[15px]">
        {rows.map((r) => (
          <div key={r.k} className="contents">
            <dt className="font-bold">{r.k}</dt>
            <dd>{r.v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-[14px] leading-snug text-gris">
        {state === "past" ? t.events.over : state === "live" ? t.events.eventStampLead : t.events.notLiveYet}
      </p>
    </section>
  );
}

/** Hora actual, leída solo en el navegador (el HTML estático no puede depender del reloj). */
export function useNow(): Date | undefined {
  const [now, setNow] = useState<Date | undefined>(undefined);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  return now;
}
