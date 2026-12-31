"use client";

import {
  CATEGORY_GROUPS,
  iconSvg,
  inGroup,
  isRubro,
  type CategoryGroup,
} from "@/lib/categories";
import { useLikes } from "@/lib/use-likes";
import { recordRouteStart } from "@/lib/account";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useNowFeeds } from "./now-feeds";
import { needsRetry, REFRESH_MS, RETRY_MS, usable } from "@/lib/aemet-data";
import { canRecommendBeach } from "@/lib/now";
import { useEffect, useMemo, useState } from "react";
import { formatDistance, distanceMeters } from "@/lib/geo";
import { pickForNow } from "@/lib/recommend";
import { useLocalFlag } from "@/lib/use-local-flag";
import { useAppLang, useAppText } from "@/i18n/app";
import type { WeatherNow } from "@/lib/weather";
import type { SeaNow } from "@/lib/sea";
import type { CoastNow } from "@/lib/coast";
import { WeatherCard } from "./weather-card";
import { CheckInButton } from "./check-in-button";
import { PlaceVisits } from "./place-visits";
import { usePassport } from "./passport-provider";
import { RoutePanel, RoutesCard } from "./route-panel";
import { buildRoute, isRoute } from "@/lib/route";
import { eventState } from "@/lib/agenda";
import { EventFacts, EventsWeek } from "./events-week";
import { CampaignsFor, ShopPerk } from "./shop-perk";

function MapLoading() {
  const t = useAppText();
  return (
    <div className="grid h-full place-items-center text-[17px] font-bold text-marca-texto">
      {t.map.loading}
    </div>
  );
}

const MapView = dynamic(() => import("./map-view").then((m) => m.MapView), {
  ssr: false,
  loading: () => <MapLoading />,
});

/**
 * true cuando la página ya ha cargado y el navegador está libre: MapLibre (≈300 KB) se pide entonces,
 * para que el panel con los sitios se vea antes y no compita con él.
 */
function useAfterLoad() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let idleId: number | undefined;
    const go = () => {
      const ric =
        window.requestIdleCallback ??
        ((cb: () => void) => window.setTimeout(cb, 200));
      idleId = ric(() => setReady(true), { timeout: 1500 });
    };
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
    return () => {
      window.removeEventListener("load", go);
      if (idleId !== undefined)
        (window.cancelIdleCallback ?? window.clearTimeout)(idleId);
    };
  }, []);
  return ready;
}

/**
 * Pantalla principal. Móvil: cabecera, mapa y hoja inferior. Escritorio (≥1024 px): mapa a pantalla
 * completa y un panel flotante a la izquierda con lo mismo (el panel usa `display: contents` en móvil).
 */
export function MapScreen({
  weather,
  sea = null,
  coast = null,
  initialPlace = null,
  initialHood = null,
  initialRoute = null,
}: {
  weather: WeatherNow | null;
  /** Estado del mar de la playa de referencia (AEMET playas). */
  sea?: SeaNow | null;
  coast?: CoastNow | null;
  /** `?lugar=` y `?barrio=` leídos en el servidor, para que el panel llegue ya pintado en el HTML. */
  initialPlace?: string | null;
  initialHood?: string | null;
  /** `?ruta=`: abre directamente el modo ruta. */
  initialRoute?: string | null;
}) {
  const { catalog, visited, progress, demo, loadError, reload } = usePassport();
  const t = useAppText();
  const [lang, setLang] = useAppLang();
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [hood, setHood] = useState<string | null>(initialHood);
  const [group, setGroup] = useState<CategoryGroup | null>(null);
  // Rubro dentro de la capa de comercio («¿dónde gasto el bono en…?»).
  const [rubro, setRubro] = useState<string | null>(null);
  const [likes, toggleLike] = useLikes();
  const [selected, setSelected] = useState<string | null>(initialPlace);
  const [routeSlug, setRouteSlug] = useState<string | null>(initialRoute);
  // Si se llega con otro ?lugar= (un enlace dentro de la app), se adopta sin recargar el mapa.
  const [lastInitial, setLastInitial] = useState(initialPlace);
  if (lastInitial !== initialPlace) {
    setLastInitial(initialPlace);
    setSelected(initialPlace);
  }
  const [howtoSeen, setHowtoSeen] = useLocalFlag("mapin:como-se-sella");
  const [howtoOpen, setHowtoOpen] = useState(false);
  const mapReady = useAfterLoad();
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

  const router = useRouter();
  const feeds = useNowFeeds(weather, sea, coast, now ?? null);
  const retry = needsRetry(feeds.weather, feeds.sea, feeds.coast);
  useEffect(() => {
    const id = setInterval(() => router.refresh(), retry ? RETRY_MS : REFRESH_MS);
    return () => clearInterval(id);
  }, [router, retry]);
  const currentWeather = now ? usable(feeds.weather) : null;
  const beachAdvice = canRecommendBeach(currentWeather, usable(feeds.sea), usable(feeds.coast));

  const hoods = useMemo(
    () => catalog.collections.filter((c) => c.kind === "neighborhood"),
    [catalog],
  );
  const routes = useMemo(() => catalog.collections.filter(isRoute), [catalog]);
  const routeCol = routes.find((r) => r.slug === routeSlug) ?? null;
  const route = useMemo(
    () => (routeCol ? buildRoute(routeCol, catalog.places, visited) : null),
    [routeCol, catalog, visited],
  );
  const routeLine = useMemo(
    () =>
      route
        ? route.stops.flatMap((s) =>
            s.place.location
              ? [{ slug: s.place.slug, n: s.n, location: s.place.location }]
              : [],
          )
        : null,
    [route],
  );
  const hoodCol = routeCol
    ? null
    : (hoods.find((h) => h.slug === hood) ?? null);
  const filterCol = routeCol ?? hoodCol;
  const mapPlaces = useMemo(
    () =>
      catalog.places.filter(
        (p) =>
          p.location &&
          p.status === "published" &&
          // Los eventos salen en el mapa mientras duran y la semana antes; sin reloj (HTML estático), no.
          (p.kind !== "event" ||
            (!!now && ["live", "soon"].includes(eventState(p, now)))) &&
          (!filterCol || filterCol.places.includes(p.slug)) &&
          (!group || routeCol || inGroup(p, group)) &&
          // Los comercios son una capa aparte: solo con el filtro «Comercio local» puesto.
          (p.kind !== "shop" || (group === "comercio" && !routeCol && (!rubro || p.categories.includes(rubro)))),
      ),
    [catalog, filterCol, group, routeCol, now, rubro],
  );
  // Rubros con algún comercio publicado, en el orden del catálogo.
  const rubros = useMemo(
    () =>
      catalog.categories.filter(
        (c) => isRubro(c.slug) && catalog.places.some((p) => p.kind === "shop" && p.status === "published" && p.categories.includes(c.slug)),
      ),
    [catalog],
  );
  const place = catalog.places.find((p) => p.slug === selected) ?? null;
  const placeHood = place
    ? hoods.find((h) => h.places.includes(place.slug))
    : null;

  const picks = useMemo(
    () =>
      pickForNow({
        places: catalog.places,
        visited,
        weather: currentWeather,
        beachAdvice,
        position,
        now,
        texts: t.reasons,
        likes,
      }),
    [catalog, visited, currentWeather, beachAdvice, position, now, t.reasons, likes],
  );

  // Cambiar de sitio no pide nada al servidor: estado local y la URL se actualiza para poder compartirla.
  const syncUrl = (slug: string | null, r: string | null) => {
    const q = new URLSearchParams();
    if (r) q.set("ruta", r);
    if (slug) q.set("lugar", slug);
    const qs = q.toString();
    window.history.replaceState(null, "", qs ? `/mapa?${qs}` : "/mapa");
  };
  const select = (slug: string | null) => {
    setSelected(slug);
    syncUrl(slug, routeSlug);
  };
  const openRoute = (r: string | null) => {
    if (r) void recordRouteStart(r);
    setRouteSlug(r);
    setSelected(null);
    syncUrl(null, r);
    // En móvil la lista queda abajo: se vuelve arriba para ver el recorrido en el mapa.
    window.scrollTo({ top: 0 });
  };

  const missing = progress.totalStamps - progress.stamps;
  const showHowto =
    howtoOpen || (!howtoSeen && progress.stamps === 0 && !place);
  const hoodsDone = progress.collections.filter(
    (c) => c.collection.kind === "neighborhood" && c.complete,
  ).length;

  return (
    <main className="relative flex flex-1 flex-col lg:h-dvh">
      {/* Panel: en móvil sus hijos se reparten alrededor del mapa; en escritorio es una columna a la
          derecha, con el menú a la izquierda y el mapa en el centro sin nada encima. */}
      <div className="contents lg:absolute lg:inset-y-0 lg:right-0 lg:z-10 lg:flex lg:w-[400px] lg:flex-col lg:overflow-hidden lg:border-l lg:border-gris-claro lg:bg-white xl:w-[420px]">
        <header className="order-1 bg-menta px-5 pt-5 pb-4 text-noche lg:bg-white lg:pb-3">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-[26px] leading-none font-black tracking-tight">
              {t.map.title}{" "}
              <span className="text-marca-texto">{catalog.city.name}</span>
            </h1>
            <Link
              href="/cartilla"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-white px-3 font-bold text-noche tabular-nums shadow-sm lg:hidden"
            >
              {progress.stamps}/{progress.totalStamps}
              <span className="sr-only"> {t.level.stampsSr}</span>
            </Link>
            <button
              type="button"
              lang={lang === "es" ? "en" : "es"}
              onClick={() => setLang(lang === "es" ? "en" : "es")}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-2 text-[15px] font-bold text-noche underline lg:hidden"
            >
              {lang === "es" ? "EN" : "ES"}
              <span className="sr-only"> ({t.nav.langLabel})</span>
            </button>
          </div>
          <p className="mt-1.5 text-[15px] text-gris">
            {missing > 0
              ? t.map.summary(
                  progress.stamps,
                  progress.totalStamps,
                  hoodsDone,
                  hoods.length,
                )
              : t.map.allDone}
          </p>
          <div
            className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]"
            role="group"
            aria-label={t.map.filter}
          >
            {[{ slug: null as string | null, name: t.map.all }, ...hoods].map(
              (h) => {
                const on = !routeCol && hood === h.slug;
                const stat = h.slug
                  ? progress.collections.find(
                      (c) => c.collection.slug === h.slug,
                    )
                  : null;
                return (
                  <button
                    key={h.slug ?? "todos"}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      setHood(h.slug);
                      if (routeSlug) openRoute(null);
                    }}
                    className={`min-h-10 shrink-0 rounded-full px-3.5 text-[14px] font-bold whitespace-nowrap transition-colors duration-150 ${on ? "bg-noche text-white" : "bg-white text-noche ring-1 ring-gris-claro hover:ring-marca"}`}
                  >
                    {h.name}
                    {stat && (
                      <span
                        className={`ml-1.5 tabular-nums ${on ? "text-white/75" : "text-gris"}`}
                      >
                        {stat.done}/{stat.total}
                      </span>
                    )}
                  </button>
                );
              },
            )}
          </div>
          <div
            className="-mx-5 mt-2 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]"
            role="group"
            aria-label={t.map.categoriesLabel}
          >
            {[null, ...CATEGORY_GROUPS.map((g) => g.slug)].map((g) => {
              const on = !routeCol && group === g;
              return (
                <button
                  key={g ?? "todo"}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setGroup(g);
                    if (routeSlug) openRoute(null);
                  }}
                  className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md px-3 text-[14px] font-bold whitespace-nowrap transition-colors duration-150 ${on ? "bg-marca-boton text-white" : "bg-white text-noche ring-1 ring-gris-claro hover:ring-marca"}`}
                >
                  {g && (
                    <span
                      className="grid place-items-center"
                      dangerouslySetInnerHTML={{ __html: iconSvg(g, 16) }}
                    />
                  )}
                  {g ? t.map.groups[g] : t.map.allTypes}
                </button>
              );
            })}
          </div>
          {group === "comercio" && !routeCol && rubros.length > 0 && (
            <div
              className="-mx-5 mt-2 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]"
              role="group"
              aria-label={t.shop.rubrosLabel}
            >
              {[{ slug: null as string | null, name: t.shop.allRubros }, ...rubros].map((r) => {
                const on = rubro === r.slug;
                return (
                  <button
                    key={r.slug ?? "todos"}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setRubro(r.slug)}
                    className={`min-h-10 shrink-0 rounded-full px-3.5 text-[14px] font-bold whitespace-nowrap transition-colors duration-150 ${on ? "bg-noche text-white" : "bg-white text-noche ring-1 ring-gris-claro hover:ring-marca"}`}
                  >
                    {r.name}
                  </button>
                );
              })}
            </div>
          )}
        </header>

        <div className="order-3 flex flex-1 flex-col gap-4 bg-white px-5 pt-5 pb-28 lg:overflow-y-auto lg:pb-6">
          {loadError && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-md bg-error-fondo px-3 py-2.5 text-[14px] font-semibold text-error-texto"
            >
              {t.map.loadError}
              <button
                type="button"
                className="min-h-11 shrink-0 rounded-md px-2 underline"
                onClick={reload}
              >
                {t.map.retry}
              </button>
            </div>
          )}
          {!place && !route && (
            <WeatherCard
              weather={feeds.weather}
              sea={feeds.sea}
              coast={feeds.coast}
              places={catalog.places}
              city={catalog.city.name}
            />
          )}
          {showHowto && !place && !route && (
            <section
              aria-labelledby="como"
              className="rounded-xl bg-noche p-5 text-white"
            >
              <h2 id="como" className="text-[19px] font-black">
                {t.map.howtoTitle}
              </h2>
              <ol className="mt-3 space-y-2.5 text-[15px] leading-snug text-white/85">
                {t.map.howto.map((step, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white text-[13px] font-black text-noche">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
              <button
                type="button"
                className="btn mt-4 min-h-11 w-full bg-white text-noche hover:bg-menta"
                onClick={() => {
                  setHowtoSeen(true);
                  setHowtoOpen(false);
                }}
              >
                {t.map.gotIt}
              </button>
            </section>
          )}

          {place ? (
            <section
              className="flex flex-col gap-4"
              aria-labelledby="lugar-titulo"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[14px] font-bold text-marca-texto">
                    {placeHood?.name ?? catalog.city.name}
                    {position && place.location && (
                      <span className="font-normal text-gris">
                        {" "}
                        · {t.map.away}{" "}
                        {formatDistance(
                          distanceMeters(position, place.location),
                        )}
                      </span>
                    )}
                  </p>
                  <h2
                    id="lugar-titulo"
                    className="mt-1 text-[26px] leading-tight font-black text-noche"
                  >
                    {place.name}
                  </h2>
                  <p className="mt-1.5 text-[16px] leading-snug text-gris">
                    {place.summary}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={t.map.close}
                  className="grid size-11 shrink-0 place-items-center rounded-md bg-menta text-noche"
                  onClick={() => select(null)}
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
              <EventFacts place={place} />
              <ShopPerk place={place} compact />
              {!visited.has(place.slug) && place.kind !== "custom" && place.kind !== "event" && place.kind !== "shop" && (
                <p className="rounded-md bg-menta px-3 py-2 text-[14px] leading-snug text-noche">
                  {t.map.howToStamp}
                </p>
              )}
              <PlaceVisits place={place} />
              <div className="flex flex-col gap-2.5">
                <CheckInButton place={place} />
                <Link href={`/lugar/${place.slug}`} className="btn-outline">
                  {t.map.fullCard}
                </Link>
              </div>
            </section>
          ) : route ? (
            <RoutePanel
              route={route}
              position={position}
              onSelect={select}
              onExit={() => openRoute(null)}
            />
          ) : (
            <>
              {!hoodCol && !group && (
                <EventsWeek
                  places={catalog.places}
                  city={catalog.city.name}
                  now={now}
                  visited={visited}
                  onSelect={select}
                />
              )}
              {!hoodCol && (
                <RoutesCard
                  routes={routes}
                  places={catalog.places}
                  visited={visited}
                  onStart={openRoute}
                />
              )}
              {!hoodCol && !group && (
                <section
                  aria-labelledby="gustos"
                  className="rounded-xl bg-menta px-4 py-3.5"
                >
                  <h2 id="gustos" className="text-[17px] font-black text-noche">
                    {t.map.likesTitle}
                  </h2>
                  <p className="mt-0.5 text-[14px] text-gris">
                    {t.map.likesLead}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {CATEGORY_GROUPS.filter((x) => x.slug !== "comercio").map(({ slug: g }) => {
                      const on = likes.includes(g);
                      return (
                        <button
                          key={g}
                          type="button"
                          aria-pressed={on}
                          onClick={() => toggleLike(g)}
                          className={`inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 text-[14px] font-bold transition-colors duration-150 ${on ? "bg-marca-boton text-white" : "bg-white text-noche ring-1 ring-gris-claro hover:ring-marca"}`}
                        >
                          <span
                            className="grid place-items-center"
                            dangerouslySetInnerHTML={{ __html: iconSvg(g, 16) }}
                          />
                          {t.map.groups[g]}
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}
              {group === "comercio" && !hoodCol && (
                <>
                  <p className="rounded-xl bg-menta px-4 py-3 text-[14px] leading-snug text-noche">{t.shop.layerLead}</p>
                  <CampaignsFor />
                </>
              )}
              <section aria-labelledby="lista">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 id="lista" className="text-[21px] font-black text-noche">
                    {hoodCol
                      ? group
                        ? `${hoodCol.name} · ${t.map.groups[group]}`
                        : hoodCol.name
                      : group
                        ? t.map.groups[group]
                        : currentWeather || position
                          ? t.map.now
                          : t.map.start}
                  </h2>
                  {!showHowto && (
                    <button
                      type="button"
                      className="text-[14px] font-bold text-marca-texto underline"
                      onClick={() => setHowtoOpen(true)}
                    >
                      {t.map.howtoReopen}
                    </button>
                  )}
                </div>
                <ul className="mt-2 flex flex-col">
                  {(hoodCol || group
                    ? (hoodCol
                        ? hoodCol.places
                        : catalog.places
                            .filter(
                              (p) =>
                                p.status === "published" &&
                                inGroup(p, group!) &&
                                (p.kind !== "shop" || !rubro || p.categories.includes(rubro)) &&
                                (p.kind !== "event" ||
                                  (!!now && eventState(p, now) !== "past")),
                            )
                            .map((p) => p.slug)
                      )
                        .filter(
                          (s) =>
                            !group ||
                            inGroup(
                              catalog.places.find((p) => p.slug === s) ?? {
                                categories: [],
                              },
                              group,
                            ),
                        )
                        .map((s) => ({
                          place: catalog.places.find((p) => p.slug === s)!,
                          reason: null as string | null,
                          distance: null as number | null,
                        }))
                        .filter((x) => x.place)
                    : picks
                  ).map((p) => {
                    const on = visited.has(p.place.slug);
                    return (
                      <li
                        key={p.place.slug}
                        className="border-b border-gris-claro last:border-0"
                      >
                        <button
                          type="button"
                          onClick={() => select(p.place.slug)}
                          className="flex min-h-16 w-full items-center gap-3 rounded-md py-3 text-left hover:bg-menta/60"
                        >
                          <span
                            aria-hidden="true"
                            className={`grid size-9 shrink-0 place-items-center rounded-full ${on ? "bg-marca text-white" : "border-2 border-dashed border-marca/60"}`}
                          >
                            {on && (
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
                                <path d="m5 12.5 4.5 4.5L19 7.5" />
                              </svg>
                            )}
                          </span>
                          <span className="flex-1">
                            <span className="block text-[17px] leading-tight font-bold text-noche">
                              {p.place.name}
                            </span>
                            <span className="mt-0.5 block text-[14px] leading-snug text-gris">
                              {on
                                ? t.map.stamped
                                : (p.reason ?? p.place.summary)}
                            </span>
                          </span>
                          {p.distance !== null && (
                            <span className="text-[14px] font-semibold text-gris tabular-nums">
                              {formatDistance(p.distance)}
                            </span>
                          )}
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
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </>
          )}
          {demo && (
            <p className="mt-auto text-[13px] text-gris lg:hidden">{t.map.demo}</p>
          )}
        </div>
      </div>

      <div className="relative order-2 h-[44dvh] min-h-72 overflow-hidden bg-menta lg:absolute lg:inset-y-0 lg:right-[400px] lg:left-0 lg:h-auto xl:right-[420px]">
        {!mapReady ? (
          <MapLoading />
        ) : (
          <MapView
            city={catalog.city}
            places={mapPlaces}
            visited={visited}
            selected={selected}
            onSelect={select}
            onPosition={setPosition}
            route={routeLine}
          />
        )}
        <div className="pointer-events-none absolute bottom-3 left-3 flex gap-2 text-[13px] font-bold text-noche lg:right-5 lg:bottom-5 lg:left-auto">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 shadow-sm">
            <span className="size-3 rounded-full bg-marca" /> {t.map.stamped}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 shadow-sm">
            <span className="size-3 rounded-full border-[2.5px] border-marca bg-white" />{" "}
            {t.map.toStamp}
          </span>
        </div>
      </div>
    </main>
  );
}
