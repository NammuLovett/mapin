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
  loading: () => <div className="grid h-full place-items-center font-hand text-xl">Desplegando el mapa…</div>,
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
    <main className="flex flex-1 flex-col gap-3 px-3.5 pt-4">
      <header className="flex items-center justify-between px-1.5">
        <div className="flex items-baseline gap-2">
          <h1 className="text-3xl font-extrabold tracking-tight">
            MAP<span className="text-mint">!</span>N
          </h1>
          <span className="font-hand text-2xl text-pine">{catalog.city.name}</span>
        </div>
        <Link href="/cartilla" className="chip bg-sun text-sm shadow-[2px_2px_0_#141414]" aria-label="Ver mi cartilla">
          ★ {progress.stamps}/{progress.totalStamps}
        </Link>
      </header>
      <p className="px-1.5 font-hand text-xl text-muted">
        Tu ciudad, completada. {missing > 0 ? `Te faltan ${missing}.` : "¡La tienes entera!"}
      </p>
      {demo && (
        <p className="mx-1.5 rounded-xl border-2 border-dashed border-ink bg-white px-3 py-2 text-xs">
          Modo demo: datos de ejemplo y cartilla guardada en este navegador.{" "}
          <Link href="/demo/qr" className="font-bold underline">
            Ver los QR de prueba
          </Link>
        </p>
      )}

      <div className="card relative h-[46dvh] min-h-72 overflow-hidden">
        <MapView
          city={catalog.city}
          places={mapPlaces}
          visited={visited}
          selected={selected}
          onSelect={select}
          onPosition={setPosition}
        />
        <div className="pointer-events-none absolute bottom-3 left-3 flex gap-2">
          <span className="chip">
            <span className="size-2.5 rounded-full border-[1.5px] border-ink bg-mint" /> Visitado
          </span>
          <span className="chip">
            <span className="size-2.5 rounded-full border-[1.5px] border-ink bg-white" /> Pendiente
          </span>
        </div>
      </div>

      {place ? (
        <section className="card flex flex-col gap-3 p-4" aria-label={place.name}>
          <div className="flex items-start justify-between gap-3">
            <div>
              {position && place.location && (
                <p className="text-xs font-bold uppercase text-pine">
                  A {formatDistance(distanceMeters(position, place.location))}
                </p>
              )}
              <h2 className="text-xl font-extrabold leading-tight">{place.name}</h2>
              <p className="text-sm text-muted">{place.summary}</p>
            </div>
            <button type="button" aria-label="Cerrar" className="chip" onClick={() => select(null)}>
              ✕
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Link href={`/lugar/${place.slug}`} className="btn-ghost text-sm">
              Ver ficha
            </Link>
            <CheckInButton place={place} />
          </div>
        </section>
      ) : (
        <section className="card p-4" aria-labelledby="ahora">
          <h2 id="ahora" className="font-extrabold">
            Ahora mismo
          </h2>
          <ul className="mt-2 flex flex-col gap-2">
            {picks.map((p) => (
              <li key={p.place.slug}>
                <button
                  type="button"
                  onClick={() => select(p.place.slug)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border-2 border-ink bg-cream px-3 py-2 text-left"
                >
                  <span>
                    <span className="block font-bold">{p.place.name}</span>
                    <span className="block text-sm text-muted">{p.reason}</span>
                  </span>
                  {p.distance !== null && <span className="text-xs font-bold">{formatDistance(p.distance)}</span>}
                </button>
              </li>
            ))}
          </ul>
          {weather && <p className="mt-2 text-[11px] text-muted">Fuente: AEMET</p>}
        </section>
      )}
    </main>
  );
}
