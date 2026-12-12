"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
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
  // Si el estilo del mapa no llega (sin red, servidor caído), se avisa en vez de dejar un lienzo vacío.
  const [failed, setFailed] = useState(false);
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
      locale: {
        "GeolocateControl.FindMyLocation": "Buscar mi ubicación",
        "GeolocateControl.LocationNotAvailable": "Ubicación no disponible",
        "NavigationControl.ZoomIn": "Acercar",
        "NavigationControl.ZoomOut": "Alejar",
        "NavigationControl.ResetBearing": "Orientar al norte",
        "AttributionControl.ToggleAttribution": "Ver créditos del mapa",
      },
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    const geo = new maplibregl.GeolocateControl({ trackUserLocation: true, positionOptions: { enableHighAccuracy: true } });
    geo.on("geolocate", (e) =>
      onPositionRef.current?.({ lat: e.coords.latitude, lng: e.coords.longitude }),
    );
    m.addControl(geo, "top-right");
    m.on("style.load", () => {
      setFailed(false);
      inkStyle(m);
    });
    m.on("error", (e) => {
      if (!m.isStyleLoaded()) setFailed(true);
      console.warn("[mapa]", e.error?.message);
    });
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
    const keep = new Set(places.map((p) => p.slug));
    for (const [slug, { marker }] of current) {
      if (!keep.has(slug)) {
        marker.remove();
        current.delete(slug);
      }
    }
    for (const p of places) {
      if (!p.location || current.has(p.slug)) continue;
      const el = document.createElement("button");
      el.type = "button";
      el.className = "mapin-marker";
      el.setAttribute("aria-label", p.name);
      el.title = p.name;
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
    if (p?.location && map.current)
      map.current.easeTo({ center: [p.location.lng, p.location.lat], duration: 600, padding: panelPadding() });
  }, [selected, places]);

  // Al filtrar por barrio, encuadrar sus sitios.
  useEffect(() => {
    const m = map.current;
    const pts = places.filter((p) => p.location).map((p) => [p.location!.lng, p.location!.lat] as [number, number]);
    if (!m || pts.length < 2 || selected) return;
    const b = new maplibregl.LngLatBounds(pts[0], pts[0]);
    pts.forEach((pt) => b.extend(pt));
    const pad = panelPadding();
    m.fitBounds(b, { padding: { top: 60, bottom: 60, right: 60, left: 60 + pad.left }, maxZoom: 16, duration: 700 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places]);

  return (
    <div className="relative h-full w-full">
      <div ref={container} className="h-full w-full" role="region" aria-label={`Mapa de ${city.name}`} />
      {failed && (
        <p role="status" className="absolute inset-x-4 top-4 rounded-md bg-white px-4 py-3 text-[14px] leading-snug text-noche shadow-md lg:right-auto lg:left-[450px] lg:max-w-sm">
          No se han podido cargar las calles del mapa. Los sitios siguen marcados y puedes elegirlos en la lista.
        </p>
      )}
    </div>
  );
}

/** En escritorio el panel flotante tapa la izquierda del mapa: se desplaza el centro. */
function panelPadding() {
  const wide = typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;
  return { top: 0, bottom: 0, right: 0, left: wide ? 430 : 0 };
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
    if (layer.type === "background") set(id, "background-color", "#f7faf9");
    else if (layer.type === "fill") {
      set(id, "fill-color", water ? "#bfe6f0" : green ? "#d4f3ea" : /building/.test(id) ? "#ececec" : "#f7faf9");
      set(id, "fill-outline-color", water ? "#bfe6f0" : "#e4e7ea");
    } else if (layer.type === "fill-extrusion") {
      set(id, "fill-extrusion-color", "#ececec");
    } else if (layer.type === "line") {
      set(id, "line-color", water ? "#bfe6f0" : /rail/.test(id) ? "#9aa3ad" : /boundary/.test(id) ? "#7d7d7d" : /casing/.test(id) ? "#d9dde1" : "#ffffff");
    } else if (layer.type === "symbol") {
      set(id, "text-color", water ? "#2a6f86" : "#293241");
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
