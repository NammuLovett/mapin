"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import { useEffect, useRef } from "react";
import type { City, Place } from "@/lib/types";

/** Estilo libre y sin clave, recoloreado con inkStyle. Más adelante: estilo ilustrado propio. */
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
    m.on("style.load", () => inkStyle(m));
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

/**
 * Pasa el estilo de OpenFreeMap a las tintas de Mapin (DESIGN.md): papel blanco, agua verde claro,
 * parques amarillo cartel, calles blancas con borde gris y rótulos en tinta azul marino.
 */
function inkStyle(m: maplibregl.Map) {
  const set = (id: string, prop: string, value: string | number) => {
    try {
      m.setPaintProperty(id, prop as Parameters<typeof m.setPaintProperty>[1], value);
    } catch {
      /* capa sin esa propiedad */
    }
  };
  for (const layer of m.getStyle().layers ?? []) {
    const id = layer.id;
    const water = /water|ocean|sea|river/.test(id);
    const green = /park|landcover|landuse|grass|wood|forest/.test(id);
    if (layer.type === "background") set(id, "background-color", "#ffffff");
    else if (layer.type === "fill") {
      set(id, "fill-color", water ? "#bfeed6" : green ? "#fff7b3" : /building/.test(id) ? "#eef1f5" : "#ffffff");
      set(id, "fill-outline-color", water ? "#bfeed6" : "#e3e8ee");
    } else if (layer.type === "fill-extrusion") {
      set(id, "fill-extrusion-color", "#eef1f5");
    } else if (layer.type === "line") {
      set(id, "line-color", water ? "#bfeed6" : /rail/.test(id) ? "#8a9bb0" : /boundary/.test(id) ? "#ff4f9a" : /casing/.test(id) ? "#c9d2dc" : "#ffffff");
    } else if (layer.type === "symbol") {
      set(id, "text-color", water ? "#0b7a47" : "#0e2a47");
      set(id, "text-halo-color", "#ffffff");
      set(id, "icon-opacity", 0.55);
    }
  }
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
