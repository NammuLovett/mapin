"use client";

import Link from "next/link";
import { useAppText } from "@/i18n/app";
import { formatDistance } from "@/lib/geo";
import {
  buildRoute,
  directionsUrl,
  walkMinutes,
  type RouteState,
} from "@/lib/route";
import type { Collection, Place } from "@/lib/types";
import { CheckInButton } from "./check-in-button";

const CHECK_PATH = "m5 12.5 4.5 4.5L19 7.5";

/** Tarjeta de la lista: rutas disponibles con su longitud y lo que llevas. */
export function RoutesCard({
  routes,
  places,
  visited,
  onStart,
}: {
  routes: Collection[];
  places: Place[];
  visited: Set<string>;
  onStart: (slug: string) => void;
}) {
  const t = useAppText();
  if (routes.length === 0) return null;
  return (
    <section
      aria-labelledby="rutas"
      className="rounded-xl border-[1.5px] border-gris-claro p-4"
    >
      <h2 id="rutas" className="text-[19px] font-black text-noche">
        {t.route.title}
      </h2>
      <p className="mt-0.5 text-[14px] leading-snug text-gris">
        {t.route.lead}
      </p>
      <ul className="mt-3 flex flex-col gap-2.5">
        {routes.map((c) => {
          const r = buildRoute(c, places, visited);
          const started = r.done > 0 && r.next;
          return (
            <li key={c.slug}>
              <button
                type="button"
                onClick={() => onStart(c.slug)}
                className="flex min-h-16 w-full items-center gap-3 rounded-md bg-menta px-3 py-3 text-left text-noche hover:bg-menta/70"
              >
                <span className="flex-1">
                  {c.theme && (
                    <span className="mb-1 inline-block rounded-md bg-white px-2 py-0.5 text-[13px] font-bold text-marca-texto">
                      {t.route.themes[c.theme]}
                    </span>
                  )}
                  <span className="block text-[17px] leading-tight font-bold">
                    {c.name}
                  </span>
                  <span className="mt-0.5 block text-[14px] leading-snug text-gris tabular-nums">
                    {r.done > 0
                      ? t.route.progress(r.done, r.total)
                      : t.route.stops(r.total)}{" "}
                    · {formatDistance(r.meters)}
                  </span>
                </span>
                <span className="text-[14px] font-bold whitespace-nowrap text-marca-texto">
                  {!r.next
                    ? t.route.done
                    : started
                      ? t.route.resume
                      : t.route.start}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Panel del modo ruta: siguiente parada destacada y la lista numerada. */
export function RoutePanel({
  route,
  position,
  onSelect,
  onExit,
}: {
  route: RouteState;
  position: { lat: number; lng: number } | null;
  onSelect: (slug: string) => void;
  onExit: () => void;
}) {
  const t = useAppText();
  const { next } = route;
  const pct = route.total ? Math.round((route.done / route.total) * 100) : 0;

  return (
    <section aria-labelledby="ruta-titulo" className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[14px] font-bold text-marca-texto">
            {t.route.title}
          </p>
          <h2
            id="ruta-titulo"
            className="mt-1 text-[26px] leading-tight font-black text-noche"
          >
            {route.collection.name}
          </h2>
          <p className="mt-1 text-[15px] text-gris tabular-nums">
            {t.route.walk(
              formatDistance(route.meters),
              walkMinutes(route.meters),
            )}
          </p>
          {route.collection.intro && (
            <p className="mt-2 text-[15px] leading-snug text-noche">
              {route.collection.intro}
            </p>
          )}
        </div>
        <button
          type="button"
          aria-label={t.route.exit}
          title={t.route.exit}
          className="grid size-11 shrink-0 place-items-center rounded-md bg-menta text-noche"
          onClick={onExit}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <div>
        <div className="flex justify-between text-[14px] font-bold text-noche tabular-nums">
          <span>{t.route.progress(route.done, route.total)}</span>
          <span>{pct}%</span>
        </div>
        <div
          className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-gris-claro"
          role="progressbar"
          aria-valuenow={route.done}
          aria-valuemin={0}
          aria-valuemax={route.total}
          aria-label={t.route.progress(route.done, route.total)}
        >
          <div
            className="h-full rounded-full bg-marca transition-[width] duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {next ? (
        <div className="rounded-xl bg-noche p-4 text-white">
          <p className="text-[14px] font-bold text-white/80">
            {t.route.next} · {t.route.stop(next.n)}
          </p>
          <button
            type="button"
            onClick={() => onSelect(next.place.slug)}
            className="mt-1 block text-left text-[22px] leading-tight font-black underline-offset-4 hover:underline"
          >
            {next.place.name}
          </button>
          <p className="mt-1 text-[15px] leading-snug text-white/85">
            {!next.place.location
              ? t.route.anywhere
              : next.leg !== null
                ? t.route.fromPrev(
                    formatDistance(next.leg),
                    walkMinutes(next.leg),
                  )
                : next.place.summary}
          </p>
          <div className="mt-3 flex flex-col gap-2.5">
            <CheckInButton place={next.place} />
            {next.place.location && (
              <a
                className="btn min-h-11 bg-white text-noche hover:bg-menta"
                target="_blank"
                rel="noopener noreferrer"
                href={directionsUrl(next.place.location, position)}
              >
                {t.route.directions}
              </a>
            )}
          </div>
        </div>
      ) : (
        <div role="status" className="rounded-xl bg-menta p-4 text-noche">
          <p className="text-[22px] font-black">{t.route.done}</p>
          <p className="mt-1 text-[15px] leading-snug">{t.route.doneLead}</p>
          <Link href="/cartilla" className="btn-primary mt-3">
            {t.celebration.seeStamps}
          </Link>
        </div>
      )}

      <div>
        <h3 className="text-[17px] font-black text-noche">
          {t.route.allStops}
        </h3>
        <ol className="mt-1 flex flex-col">
          {route.stops.map((s) => {
            const isNext = next?.place.slug === s.place.slug;
            return (
              <li
                key={s.place.slug}
                className="border-b border-gris-claro last:border-0"
              >
                <button
                  type="button"
                  onClick={() => onSelect(s.place.slug)}
                  aria-current={isNext ? "step" : undefined}
                  className="flex min-h-14 w-full items-center gap-3 rounded-md py-2.5 text-left hover:bg-menta/60"
                >
                  <span
                    aria-hidden="true"
                    className={`grid size-9 shrink-0 place-items-center rounded-full text-[15px] font-black ${
                      s.done
                        ? "bg-marca text-white"
                        : isNext
                          ? "bg-noche text-white"
                          : "border-2 border-marca bg-white text-noche"
                    }`}
                  >
                    {s.done ? (
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d={CHECK_PATH} />
                      </svg>
                    ) : (
                      s.n
                    )}
                  </span>
                  <span className="flex-1">
                    <span className="sr-only">{t.route.stop(s.n)}: </span>
                    <span className="block text-[16px] leading-tight font-bold text-noche">
                      {s.place.name}
                    </span>
                    <span className="mt-0.5 block text-[14px] leading-snug text-gris">
                      {s.done
                        ? t.map.stamped
                        : !s.place.location
                          ? t.route.anywhere
                          : s.leg !== null
                            ? `${formatDistance(s.leg)} · ${walkMinutes(s.leg)} min`
                            : s.place.summary}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-[13px] leading-snug text-gris">
          {t.route.estimate}
        </p>
      </div>
    </section>
  );
}
