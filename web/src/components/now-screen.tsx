"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ceutaEn } from "@/data/ceuta.en";
import { screenText, type ScreenText } from "@/i18n/screen";
import { CITY_TZ, formatEventDates, type AgendaItem } from "@/lib/agenda";
import { localizeCatalog } from "@/lib/catalog-i18n";
import type { CoastNow } from "@/lib/coast";
import { nowEvents, nowTips, stormWarning, type NowTip } from "@/lib/now";
import { portusEnabled, portusMapUrl, type PortusMap } from "@/lib/portus";
import type { SeaLevel, SeaNow } from "@/lib/sea";
import type { Catalog } from "@/lib/types";
import type { WeatherNow } from "@/lib/weather";
import { BrandLogo } from "./site/brand-logo";

type Lang = "es" | "en";
export type ScreenLangMode = Lang | "alterna";

type Slide = { kind: "tip"; tip: NowTip } | { kind: "events" } | { kind: "portus"; map: PortusMap };

/** Segundos que se queda cada diapositiva. */
const SLIDE_S = 12;
/** Pide al servidor tiempo, mar y catálogo nuevos cada 15 minutos (todo va cacheado una hora). */
const REFRESH_MS = 15 * 60_000;
/** Recarga entera cada 6 horas, por si la tele lleva días encendida. */
const RELOAD_MS = 6 * 3_600_000;

// Sin clave de AEMET se enseña un ejemplo marcado como tal, igual que en la tarjeta del mapa.
const SAMPLE_WEATHER: WeatherNow = { rainProbability: 10, maxTemp: 19, sky: "Poco nuboso", wind: "poniente", windSpeed: 20, source: "AEMET" };
const SAMPLE_SEA: SeaNow = { beach: "La Ribera - El Chorrillo", wavesAm: "debil", wavesPm: "moderado", waterTemp: 17, uvMax: 3, source: "AEMET" };
const SAMPLE_COAST: CoastNow = { zone: "Área de Algeciras-Ceuta", text: "", seaState: "marejadilla", swell: null, swellWest: { min: 1, max: 2 }, source: "AEMET" };

/** Ejemplos para enseñar en una reunión cómo cambia la pantalla (?ejemplo=lluvia o ?ejemplo=temporal). Siempre rotulados como ejemplo. */
export type ScreenExample = "lluvia" | "temporal";
const EXAMPLES: Record<ScreenExample, { weather: WeatherNow; sea: SeaNow; coast: CoastNow }> = {
  lluvia: {
    weather: { rainProbability: 85, maxTemp: 15, sky: "Cubierto con lluvia", wind: "levante", windSpeed: 25, source: "AEMET" },
    sea: { ...SAMPLE_SEA, wavesAm: "moderado", wavesPm: "moderado", uvMax: 1 },
    coast: { ...SAMPLE_COAST, seaState: "marejada", swell: { min: 1, max: 1 }, swellWest: null },
  },
  temporal: {
    weather: { rainProbability: 30, maxTemp: 16, sky: "Nuboso", wind: "levante", windSpeed: 50, source: "AEMET" },
    sea: { ...SAMPLE_SEA, wavesAm: "fuerte", wavesPm: "fuerte", uvMax: 2 },
    coast: { ...SAMPLE_COAST, seaState: "fuerte marejada", swell: { min: 2, max: 3 } },
  },
};

function useClock(): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = setInterval(tick, 15_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function useAutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    const refresh = setInterval(() => router.refresh(), REFRESH_MS);
    const reload = setTimeout(() => window.location.reload(), RELOAD_MS);
    return () => {
      clearInterval(refresh);
      clearTimeout(reload);
    };
  }, [router]);
}

const fmt = (now: Date, lang: Lang, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(lang === "es" ? "es-ES" : "en-GB", { timeZone: CITY_TZ, ...o }).format(now);

export function NowScreen({
  catalog,
  weather,
  sea,
  coast,
  mode,
  example = null,
}: {
  catalog: Catalog;
  weather: WeatherNow | null;
  sea: SeaNow | null;
  coast: CoastNow | null;
  mode: ScreenLangMode;
  example?: ScreenExample | null;
}) {
  useAutoRefresh();
  const now = useClock();
  const [index, setIndex] = useState(0);
  const [round, setRound] = useState(0);
  const [paused, setPaused] = useState(false);

  const lang: Lang = mode === "alterna" ? (round % 2 === 0 ? "es" : "en") : mode;
  const t = screenText[lang];
  const ex = example ? EXAMPLES[example] : null;
  const sample = !weather || !!ex;
  const w = ex?.weather ?? weather ?? SAMPLE_WEATHER;
  const s = ex?.sea ?? (weather ? sea : SAMPLE_SEA);
  const c = ex?.coast ?? (weather ? coast : SAMPLE_COAST);
  const places = useMemo(
    () => (lang === "en" ? localizeCatalog(catalog, ceutaEn) : catalog).places,
    [catalog, lang],
  );

  const tips = useMemo(() => (now ? nowTips({ places, weather: w, sea: s, now }) : []), [places, w, s, now]);
  const events = useMemo(() => (now ? nowEvents(places, now, 4) : []), [places, now]);
  const slides: Slide[] = useMemo(
    () => [
      ...tips.map((tip) => ({ kind: "tip" as const, tip })),
      { kind: "events" as const },
      ...(portusEnabled ? (["waves", "sea-level"] as const).map((map) => ({ kind: "portus" as const, map })) : []),
    ],
    [tips],
  );
  const total = slides.length;
  const current = slides[index % Math.max(total, 1)];

  useEffect(() => {
    if (paused || total === 0) return;
    const id = setTimeout(() => {
      if (index + 1 >= total) {
        setIndex(0);
        setRound((r) => r + 1);
      } else setIndex(index + 1);
    }, SLIDE_S * 1000);
    return () => clearTimeout(id);
  }, [index, total, paused]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.docTitle;
  }, [lang, t.docTitle]);

  const storm = stormWarning(w, s, c);

  return (
    <main className="grid h-dvh w-full grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden bg-white text-noche portrait:flex portrait:h-auto portrait:min-h-dvh portrait:flex-col portrait:overflow-visible">
      <header className="flex items-center justify-between gap-12 px-16 pt-8 pb-6 portrait:gap-6 portrait:px-8">
        <div className="flex items-center gap-10 portrait:flex-col portrait:items-start portrait:gap-4">
          <BrandLogo label="Mapin" className="h-[5.5rem] w-auto" />
          <h1 className="text-[4rem] leading-none font-black tracking-[-0.02em]">{t.title(catalog.city.name)}</h1>
        </div>
        <div className="text-right" aria-live="off">
          {now && (
            <>
              <p className="text-[4rem] leading-none font-black tabular-nums">
                {fmt(now, lang, { hour: "2-digit", minute: "2-digit", hour12: false })}
              </p>
              <p className="mt-2 text-[1.5rem] font-bold text-marca-texto first-letter:uppercase">
                {fmt(now, lang, { weekday: "long", day: "numeric", month: "long" })}
              </p>
            </>
          )}
        </div>
      </header>

      <div className="grid min-h-0 grid-cols-[minmax(0,5fr)_minmax(0,8fr)] gap-10 px-16 pb-8 portrait:grid-cols-1 portrait:gap-6 portrait:px-8">
        <div className="flex min-h-0 flex-col gap-5">
          <WeatherPanel t={t} w={w} lang={lang} />
          <SeaPanel t={t} sea={s} />
          <BoatsPanel t={t} storm={storm} strait={coastLine(t, c, lang)} />
          <p className="mt-auto text-[1.125rem] text-gris">{sample ? t.sample : t.source}</p>
        </div>

        <section aria-roledescription={t.carousel} aria-label={t.tipsTitle} className="relative min-h-0 overflow-hidden rounded-[1.75rem] bg-menta portrait:order-first portrait:aspect-square">
          {current && (
            <div key={`${lang}-${index}`} className="now-fade absolute inset-0">
              {current.kind === "tip" && <TipSlide t={t} tip={current.tip} />}
              {current.kind === "events" && now && <EventsSlide t={t} items={events} now={now} lang={lang} />}
              {current.kind === "portus" && <PortusSlide t={t} map={current.map} lang={lang} />}
            </div>
          )}
        </section>
      </div>

      <footer className="flex items-center gap-10 bg-noche px-16 py-5 text-white portrait:mt-auto portrait:gap-6 portrait:px-8 portrait:py-8">
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG estático del QR, no necesita optimizar */}
        <img src="/img/qr-mapa.svg" alt={t.qrAlt} width={168} height={168} className="size-[9rem] rounded-[1.125rem] bg-white p-2" />
        <div className="min-w-0 flex-1">
          <p className="text-[2.5rem] leading-tight font-black">{t.qrTitle}</p>
          <p className="mt-2 text-[1.5rem] text-menta">{t.qrLead}</p>
        </div>
        <div className="flex flex-col items-end gap-4">
          <div className="flex gap-3" aria-label={t.slide(index + 1, total)} role="img">
            {slides.map((_, i) => (
              <span key={i} className={`h-3 rounded-full transition-all duration-300 ${i === index ? "w-10 bg-marca" : "w-3 bg-white/40"}`} />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="min-h-11 rounded-md border border-white/40 px-4 text-[1rem] font-bold text-white hover:bg-white/10"
          >
            {paused ? t.play : t.pause}
          </button>
        </div>
      </footer>
    </main>
  );
}

function Card({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[1.75rem] bg-menta px-8 py-5">
      <h2 className="flex items-baseline gap-4 text-[1.375rem] font-black tracking-wide text-marca-texto uppercase">
        {title}
        {note && <span className="text-[1rem] font-bold tracking-normal text-gris normal-case">{note}</span>}
      </h2>
      {children}
    </section>
  );
}

function WeatherPanel({ t, w, lang }: { t: ScreenText; w: WeatherNow; lang: Lang }) {
  const rainy = w.rainProbability >= 50;
  return (
    <Card title={t.weather}>
      <div className="mt-2 flex items-center gap-6">
        <span aria-hidden="true" className="grid size-20 shrink-0 place-items-center rounded-full bg-white">
          {rainy ? (
            <svg viewBox="0 0 24 24" className="size-14 text-info" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M7 15a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1.5A3.5 3.5 0 0 1 17 15Z" />
              <path d="M9 18l-1 2M13 18l-1 2M17 18l-1 2" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="size-14 text-aviso" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <circle cx="12" cy="12" r="4" fill="currentColor" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
          )}
        </span>
        <div>
          <p className="text-[4.5rem] leading-none font-black tabular-nums">
            {w.maxTemp !== null ? `${w.maxTemp}°` : "–"}
            <span className="ml-3 text-[1.375rem] font-bold text-gris">{t.max}</span>
          </p>
          {lang === "es" && w.sky && <p className="mt-1 text-[1.625rem] font-bold first-letter:uppercase">{w.sky}</p>}
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-[1.125rem] bg-white px-5 py-2">
          <dt className="text-[1.125rem] text-gris">{t.wind}</dt>
          <dd className="text-[1.625rem] font-black">
            {w.wind ? t.windName[w.wind] : t.calmWind}
            {w.windSpeed !== null && <span className="ml-2 text-[1.25rem] font-bold whitespace-nowrap text-gris">{w.windSpeed} km/h</span>}
          </dd>
        </div>
        <div className="rounded-[1.125rem] bg-white px-5 py-2">
          <dt className="text-[1.125rem] text-gris">{t.rain}</dt>
          <dd className="text-[1.625rem] font-black tabular-nums">{w.rainProbability} %</dd>
        </div>
      </dl>
    </Card>
  );
}

const SEA_DOT: Record<SeaLevel, string> = { debil: "bg-exito", moderado: "bg-aviso", fuerte: "bg-error" };

/** «Marejadilla · Mar de fondo 1 a 2 m» a partir de la predicción costera. */
function coastLine(t: ScreenText, coast: CoastNow | null, lang: Lang): string[] | null {
  if (!coast || (!coast.seaState && !coast.swell && !coast.swellWest)) return null;
  const fmtRange = (r: { min: number; max: number } | null | undefined) =>
    r ? (r.min === r.max ? `${r.min}` : `${r.min} ${lang === "es" ? "a" : "to"} ${r.max}`) : null;
  const range = fmtRange(coast.swell);
  const west = fmtRange(coast.swellWest);
  return [coast.seaState ? t.douglas[coast.seaState] : null, range ? t.swell(range) : null, !range && west ? t.swellWest(west) : null].filter(
    (x): x is string => !!x,
  );
}

function SeaPanel({ t, sea }: { t: ScreenText; sea: SeaNow | null }) {
  if (!sea) {
    return (
      <Card title={t.sea}>
        <p className="mt-2 text-[1.375rem]">{t.noSea}</p>
      </Card>
    );
  }
  const level = (l: SeaLevel | null) =>
    l ? (
      <span className="flex items-center gap-2">
        <span aria-hidden="true" className={`size-4 shrink-0 rounded-full ${SEA_DOT[l]}`} />
        {t.seaLevel[l]}
      </span>
    ) : (
      "–"
    );
  return (
    <Card title={t.sea} note={sea.beach ? t.seaBeach(sea.beach) : undefined}>
      <dl className="mt-3 grid grid-cols-4 gap-3">
        {[
          [t.morning, level(sea.wavesAm)],
          [t.afternoon, level(sea.wavesPm)],
          [t.water, sea.waterTemp !== null ? `${sea.waterTemp}°` : "–"],
          [t.uv, sea.uvMax ?? "–"],
        ].map(([label, value], i) => (
          <div key={i} className="rounded-[1.125rem] bg-white px-4 py-2">
            <dt className="text-[1.0625rem] text-gris">{label}</dt>
            <dd className="text-[1.5rem] font-black tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function BoatsPanel({ t, storm, strait }: { t: ScreenText; storm: boolean; strait: string[] | null }) {
  return (
    <section className={`rounded-[1.75rem] px-8 py-4 ${storm ? "bg-aviso/25" : "bg-gris-claro/60"}`}>
      <h2 className="flex items-center gap-3 text-[1.375rem] font-black tracking-wide uppercase">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 17c1.5 1.3 3 2 4.5 2S10.5 18.3 12 17c1.5 1.3 3 2 4.5 2s3-.7 4.5-2" />
          <path d="M5 14 4 10h16l-2 4M8 10V6h7l2 4M12 6V3" />
        </svg>
        {t.boatsTitle}
      </h2>
      {strait && (
        <p className="mt-2 flex flex-wrap items-baseline gap-x-3 text-[1.625rem] font-black">
          <span className="text-[1.125rem] font-bold text-gris">{t.strait}</span>
          {strait.map((part, i) => (
            <span key={part} className="whitespace-nowrap">
              {i > 0 && <span className="mr-3">·</span>}
              {part}
            </span>
          ))}
        </p>
      )}
      <p className="mt-1 text-[1.25rem] leading-snug">{storm ? <strong>{t.storm}</strong> : t.boatsLead}</p>
    </section>
  );
}

function TipSlide({ t, tip }: { t: ScreenText; tip: NowTip }) {
  const { place, reason } = tip;
  const why = reason === "wind" ? t.reason.wind(place.bestWithWind ? t.windName[place.bestWithWind] : "") : t.reason[reason];
  return (
    <article className="relative h-full">
      {place.photo ? (
        <Image src={place.photo.src} alt={place.photo.alt} fill sizes="62vw" quality={70} priority className="object-cover" />
      ) : (
        <NoPhotoArt place={place} />
      )}
      <div
        className={`absolute inset-x-0 bottom-0 px-12 pb-10 text-white ${place.photo ? "bg-gradient-to-t from-noche via-noche/85 to-transparent pt-40" : "bg-noche pt-10"}`}
      >
        <p className="inline-block rounded-md bg-marca-boton px-4 py-2 text-[1.5rem] font-black">{t.tipsTitle}</p>
        <h2 className="mt-4 text-[4.5rem] leading-[1.02] font-black tracking-[-0.02em]">{place.name}</h2>
        <p className="mt-3 text-[2rem] font-bold text-menta">{typeof why === "string" ? why : ""}</p>
        <p className="mt-2 max-w-[48ch] text-[1.5rem] leading-snug">{place.kind === "event" && place.venue ? `${place.venue}${place.hours ? ` · ${place.hours}` : ""}` : place.summary}</p>
        {place.photo && (
          <p className="mt-4 text-[0.9375rem] text-white/80">
            {t.photo(place.photo.author, place.photo.license)} · Wikimedia Commons
          </p>
        )}
      </div>
    </article>
  );
}

/** Sin foto (eventos): el sello de Mapin grande sobre menta, como en la cartilla. */
function NoPhotoArt({ place }: { place: NowTip["place"] }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 grid place-items-start bg-menta px-12 pt-12">
      <svg viewBox="0 0 24 24" className="size-[16rem] -rotate-6 text-marca" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
        {place.kind === "event" ? (
          <>
            <rect x="3.5" y="5" width="17" height="15" rx="2" />
            <path d="M3.5 9.5h17M8 3v4M16 3v4" />
            <path d="m9 14.5 2 2 4-4" strokeWidth="1.6" />
          </>
        ) : (
          <>
            <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
            <circle cx="12" cy="10" r="2.5" />
          </>
        )}
      </svg>
    </div>
  );
}

function EventsSlide({ t, items, now, lang }: { t: ScreenText; items: AgendaItem[]; now: Date; lang: Lang }) {
  return (
    <article className="flex h-full flex-col px-12 py-10">
      <h2 className="text-[3.5rem] leading-none font-black tracking-[-0.02em]">{t.eventsTitle}</h2>
      {items.length === 0 ? (
        <p className="mt-8 text-[1.75rem]">{t.noEvents}</p>
      ) : (
        <ul className="mt-8 flex min-h-0 flex-col gap-4">
          {items.map(({ place, state }) => {
            const live = state === "live";
            const start = new Date(live ? now : place.startsAt!);
            return (
              <li key={place.slug} className="flex items-center gap-6 rounded-[1.125rem] bg-white px-6 py-4">
                <span
                  aria-hidden="true"
                  className={`flex size-20 shrink-0 flex-col items-center justify-center rounded-md leading-none ${live ? "bg-marca-boton text-white" : "bg-menta text-noche"}`}
                >
                  <span className="text-[2rem] font-black tabular-nums">{fmt(start, lang, { day: "numeric" })}</span>
                  <span className="mt-1 text-[1rem] font-bold uppercase">{fmt(start, lang, { month: "short" }).replace(".", "")}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-3">
                    <span className="text-[1.875rem] leading-tight font-black">{place.name}</span>
                    {live && <span className="rounded-full bg-menta px-3 py-1 text-[1.125rem] font-bold text-marca-texto">{t.live}</span>}
                  </span>
                  <span className="mt-1 block text-[1.375rem] text-gris">
                    {formatEventDates(place, lang, now, t.until)}
                    {place.hours ? ` · ${place.hours}` : ""}
                    {place.venue ? ` · ${place.venue}` : ""}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
}

function PortusSlide({ t, map, lang }: { t: ScreenText; map: PortusMap; lang: Lang }) {
  const title = map === "waves" ? t.portusWaves : t.portusLevel;
  return (
    <article className="flex h-full flex-col px-12 py-10">
      <h2 className="text-[3.5rem] leading-none font-black tracking-[-0.02em]">{title}</h2>
      <iframe title={title} src={portusMapUrl(map, lang)} className="mt-6 min-h-0 w-full flex-1 rounded-[1.125rem] border-0 bg-white" loading="lazy" />
      <p className="mt-3 text-[1.125rem] text-gris">{t.portusSource}</p>
    </article>
  );
}
