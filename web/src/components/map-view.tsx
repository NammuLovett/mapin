"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import { useEffect, useRef } from "react";
import type { City, Place } from "@/lib/types";

/** Estilo libre y sin clave. Más adelante: estilo ilustrado propio. */
const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

// Copiado por scripts/copy-maplibre-worker.mjs en el postinstall.
maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

export function MapView({
  city,
  places,
  visited,
  selected,
  onSelect,
  onPosition,
}: {
  city: City;
  places: Place[];
  visited: Set<string>;
  selected: string | null;
  onSelect: (slug: string) => void;
  onPosition?: (pos: { lat: number; lng: number }) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markers = useRef(new Map<string, { marker: maplibregl.Marker; el: HTMLButtonElement }>());
  const onSelectRef = useRef(onSelect);
  const onPositionRef = useRef(onPosition);
  useEffect(() => {
    onSelectRef.current = onSelect;
    onPositionRef.current = onPosition;
  });

  // Crear el mapa una vez.
  useEffect(() => {
    if (!container.current) return;
    const m = new maplibregl.Map({
      container: container.current,
      style: STYLE_URL,
      center: city.center,
      zoom: city.zoom,
      attributionControl: { compact: true },
    });
    const geo = new maplibregl.GeolocateControl({ trackUserLocation: true, positionOptions: { enableHighAccuracy: true } });
    geo.on("geolocate", (e) =>
      onPositionRef.current?.({ lat: e.coords.latitude, lng: e.coords.longitude }),
    );
    m.addControl(geo, "top-right");
    map.current = m;
    const all = markers.current;
    return () => {
      all.clear();
      m.remove();
      map.current = null;
    };
  }, [city]);

  // Sincronizar marcadores con los lugares.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const current = markers.current;
    for (const p of places) {
      if (!p.location || current.has(p.slug)) continue;
      const el = document.createElement("button");
      el.type = "button";
      el.className = "mapin-marker";
      el.setAttribute("aria-label", p.name);
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        onSelectRef.current(p.slug);
      });
      const marker = new maplibregl.Marker({ element: el }).setLngLat([p.location.lng, p.location.lat]).addTo(m);
      current.set(p.slug, { marker, el });
    }
  }, [places]);

  // Estado visual: visitado y seleccionado.
  useEffect(() => {
    paintMarkers(markers.current, visited, selected);
  }, [visited, selected, places]);

  // Centrar en el lugar elegido.
  useEffect(() => {
    const p = places.find((x) => x.slug === selected);
    if (p?.location && map.current) map.current.easeTo({ center: [p.location.lng, p.location.lat], duration: 600 });
  }, [selected, places]);

  return <div ref={container} className="h-full w-full" role="region" aria-label={`Mapa de ${city.name}`} />;
}

const CHECK =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

function paintMarkers(
  markers: Map<string, { el: HTMLButtonElement }>,
  visited: Set<string>,
  selected: string | null,
) {
  for (const [slug, { el }] of markers) {
    el.dataset.visited = String(visited.has(slug));
    el.dataset.selected = String(selected === slug);
    el.innerHTML = visited.has(slug) ? CHECK : "";
  }
}
