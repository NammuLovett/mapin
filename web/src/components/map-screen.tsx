"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { formatDistance, distanceMeters } from "@/lib/geo";
import { pickForNow } from "@/lib/recommend";
import type { WeatherNow } from "@/lib/weather";
import { CheckInButton } from "./check-in-button";
import { usePassport } from "./passport-provider";

const MapView = dynamic(() => import("./map-view").then((m) => m.MapView), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center font-hand text-2xl text-tinta">Desplegando el mapa…</div>,
});

export function MapScreen({ weather }: { weather: WeatherNow | null }) {
  const { catalog, visited, progress, demo } = usePassport();
  const params = useSearchParams();
  const router = useRouter();
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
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
  const selected = params.get("lugar");
  const mapPlaces = useMemo(() => catalog.places.filter((p) => p.location && p.status === "published"), [catalog]);
  const place = catalog.places.find((p) => p.slug === selected) ?? null;

  const picks = useMemo(
    () => pickForNow({ places: catalog.places, visited, weather, position, now }),
    [catalog, visited, weather, position, now],
  );

  const select = (slug: string | null) =>
    router.replace(slug ? `/mapa?lugar=${encodeURIComponent(slug)}` : "/mapa", { scroll: false });

  const missing = progress.totalStamps - progress.stamps;

  return (
    <main className="flex flex-1 flex-col">
      <header className="bg-cartel px-5 pt-4 pb-9 text-tinta">
        <div className="-mx-5 -mt-4 mb-2">
        </div>
        <div className="flex items-center justify-between gap-3">
          <h1 className="flex items-baseline gap-2">
            <span className="slab text-[34px]">Mapin</span>
            <span className="font-hand text-2xl text-rosa-texto">{catalog.city.name}</span>
          </h1>
          <Link
            href="/cartilla"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-[2.5px] border-tinta bg-papel px-4 font-bold text-tinta tabular-nums"
            aria-label={`Ver mi cartilla: ${progress.stamps} de ${progress.totalStamps} sellos`}
          >
            <StampIcon />
            {progress.stamps}/{progress.totalStamps}
          </Link>
        </div>
        <p className="mt-1 text-[17px]">
          {missing > 0 ? `Te faltan ${missing} sellos para completar la ciudad.` : "¡Tienes Ceuta entera!"}
        </p>
      </header>

      <div className="relative -mt-5 h-[48dvh] min-h-72 overflow-hidden rounded-t-[22px] bg-cartel-claro">
        <MapView
          city={catalog.city}
          places={mapPlaces}
          visited={visited}
          selected={selected}
          onSelect={select}
          onPosition={setPosition}
        />
        <div className="pointer-events-none absolute bottom-8 left-3 flex gap-2 text-[13px] font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-papel px-2.5 py-1 shadow-sm">
            <span className="size-3 rotate-[-8deg] rounded-full bg-rosa" /> Sellado
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-papel px-2.5 py-1 shadow-sm">
            <span className="size-3 rounded-full border-[2.5px] border-tinta bg-papel" /> Por sellar
          </span>
        </div>
      </div>

      <div className="relative z-10 -mt-5 flex flex-1 flex-col gap-4 rounded-t-[22px] bg-papel px-5 pt-5 pb-4 shadow-[0_-8px_24px_rgb(20_44_134/0.12)]">
        <span aria-hidden="true" className="mx-auto -mt-2 h-1.5 w-10 rounded-full bg-tinta/15" />
        {place ? (
          <section className="flex flex-col gap-4" aria-labelledby="lugar-titulo">
            <div className="flex items-start justify-between gap-3">
              <div>
                {position && place.location && (
                  <p className="text-[15px] font-semibold text-niebla">
                    A {formatDistance(distanceMeters(position, place.location))} de ti
                  </p>
                )}
                <h2 id="lugar-titulo" className="slab text-[30px]">
                  {place.name}
                </h2>
                <p className="mt-1.5 text-[17px] leading-snug">{place.summary}</p>
              </div>
              <button
                type="button"
                aria-label="Cerrar"
                className="grid size-11 shrink-0 place-items-center rounded-full bg-cartel-claro text-tinta"
                onClick={() => select(null)}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Link href={`/lugar/${place.slug}`} className="btn-outline text-tinta">
                Ver ficha
              </Link>
              <CheckInButton place={place} />
            </div>
          </section>
        ) : (
          <section aria-labelledby="ahora">
            <h2 id="ahora" className="slab text-[30px]">
              Ahora mismo
            </h2>
            <ul className="mt-2 flex flex-col">
              {picks.map((p) => (
                <li key={p.place.slug} className="border-b-2 border-dashed border-tinta/15 last:border-0">
                  <button
                    type="button"
                    onClick={() => select(p.place.slug)}
                    className="flex min-h-16 w-full items-center gap-3 py-3 text-left"
                  >
                    <span className="flex-1">
                      <span className="block text-[18px] leading-tight font-bold">{p.place.name}</span>
                      <span className="mt-0.5 block text-[15px] leading-snug text-niebla">{p.reason}</span>
                    </span>
                    {p.distance !== null && (
                      <span className="text-[14px] font-semibold text-niebla tabular-nums">{formatDistance(p.distance)}</span>
                    )}
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-tinta">
                      <path d="m9 5 7 7-7 7" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
            {weather && <p className="mt-2 text-[13px] text-niebla">Tiempo: Fuente: AEMET</p>}
          </section>
        )}
        {demo && (
          <p className="rounded-[10px] border-2 border-dashed border-tinta/30 px-3 py-2 text-[14px] leading-snug">
            Modo demo: datos de ejemplo y cartilla guardada en este navegador.{" "}
            <Link href="/demo/qr" className="font-bold text-tinta underline">
              Ver los QR de prueba
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}

function StampIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <circle cx="12" cy="12" r="5" />
    </svg>
  );
}
