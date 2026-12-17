"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import type { City, Place } from "@/lib/types";
import { useAppText } from "@/i18n/app";
import { groupOf, iconSvg, type CategoryGroup } from "@/lib/categories";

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
  route = null,
}: {
  city: City;
  places: Place[];
  visited: Set<string>;
  selected: string | null;
  onSelect: (slug: string) => void;
  onPosition?: (pos: { lat: number; lng: number }) => void;
  /** Modo ruta: paradas en orden. Los pines llevan su número y una línea discontinua las une. */
  route?: { slug: string; n: number; location: { lat: number; lng: number } }[] | null;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markers = useRef(new Map<string, { marker: maplibregl.Marker; el: HTMLButtonElement }>());
  const clusters = useRef<maplibregl.Marker[]>([]);
  const regroupRef = useRef<() => void>(() => {});
  const onSelectRef = useRef(onSelect);
  const onPositionRef = useRef(onPosition);
  // Si el estilo del mapa no llega (sin red, servidor caído), se avisa en vez de dejar un lienzo vacío.
  const [failed, setFailed] = useState(false);
  const t = useAppText();
  const groupLabelRef = useRef(t.map.groupLabel);
  const routeRef = useRef(route);
  useEffect(() => {
    onSelectRef.current = onSelect;
    onPositionRef.current = onPosition;
    groupLabelRef.current = t.map.groupLabel;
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
      drawRoute(m, routeRef.current);
    });
    m.on("error", (e) => {
      if (!m.isStyleLoaded()) setFailed(true);
      console.warn("[mapa]", e.error?.message);
    });
    map.current = m;
    const all = markers.current;
    // Los pines que se tocan en pantalla se agrupan en un círculo con el número; al pulsarlo, el mapa se acerca.
    const regroup = () => groupMarkers(m, all, clusters.current, (n) => groupLabelRef.current(n));
    m.on("moveend", regroup);
    m.on("load", regroup);
    regroupRef.current = regroup;
    return () => {
      clusters.current.forEach((c) => c.remove());
      clusters.current = [];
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
      el.dataset.name = p.name;
      el.dataset.group = groupOf(p) ?? "";
      el.title = p.name;
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        onSelectRef.current(p.slug);
      });
      const marker = new maplibregl.Marker({ element: el }).setLngLat([p.location.lng, p.location.lat]).addTo(m);
      current.set(p.slug, { marker, el });
    }
    regroupRef.current();
  }, [places]);

  // Estado visual: visitado, seleccionado y número de parada.
  useEffect(() => {
    paintMarkers(markers.current, visited, selected, route);
    regroupRef.current();
  }, [visited, selected, places, route]);

  // Línea de la ruta.
  useEffect(() => {
    routeRef.current = route;
    const m = map.current;
    if (m?.isStyleLoaded()) drawRoute(m, route);
  }, [route]);

  // Centrar en el lugar elegido.
  useEffect(() => {
    const p = places.find((x) => x.slug === selected);
    if (p?.location && map.current)
      map.current.easeTo({ center: [p.location.lng, p.location.lat], zoom: Math.max(map.current.getZoom(), 16), duration: 600, padding: panelPadding() });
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
      <div ref={container} className="h-full w-full" role="region" aria-label={`${t.map.mapOf} ${city.name}`} />
      {failed && (
        <p role="status" className="absolute top-3 left-3 max-w-[calc(100%-4.5rem)] rounded-md bg-white px-3 py-2 text-[13px] leading-snug text-noche shadow-md">
          {t.map.noTiles}
        </p>
      )}
    </div>
  );
}

const TOUCH = 34; // px: dos pines más cerca que esto se tapan

function groupMarkers(
  m: maplibregl.Map,
  markers: Map<string, { marker: maplibregl.Marker; el: HTMLButtonElement }>,
  clusters: maplibregl.Marker[],
  label: (n: number) => string,
) {
  clusters.forEach((c) => c.remove());
  clusters.length = 0;
  const pts = [...markers.values()].map((x) => ({ ...x, p: m.project(x.marker.getLngLat()) }));
  const used = new Set<number>();
  pts.forEach((a, i) => {
    if (used.has(i)) return;
    const group = [i];
    pts.forEach((b, j) => {
      if (j <= i || used.has(j)) return;
      if (group.some((g) => Math.hypot(pts[g].p.x - b.p.x, pts[g].p.y - b.p.y) < TOUCH)) group.push(j);
    });
    group.forEach((g) => used.add(g));
    const hidden = group.length > 1;
    group.forEach((g) => {
      pts[g].el.style.visibility = hidden ? "hidden" : "";
      pts[g].el.tabIndex = hidden ? -1 : 0;
      pts[g].el.setAttribute("aria-hidden", hidden ? "true" : "false");
    });
    if (!hidden) return;
    const bounds = new maplibregl.LngLatBounds();
    group.forEach((g) => bounds.extend(pts[g].marker.getLngLat()));
    const el = document.createElement("button");
    el.type = "button";
    el.className = "mapin-marker mapin-cluster";
    // En modo ruta el círculo dice qué paradas junta («5·6»), para no confundirlo con una parada.
    const stops = group.map((g) => Number(pts[g].el.dataset.stop)).filter((n) => n > 0).sort((x, y) => x - y);
    el.textContent = stops.length === group.length ? stops.join("·") : String(group.length);
    if (stops.length === group.length) el.dataset.stops = "true";
    el.setAttribute("aria-label", stops.length === group.length ? `${el.textContent}: ${label(group.length)}` : label(group.length));
    el.addEventListener("click", (ev) => {
      ev.stopPropagation();
      m.fitBounds(bounds, { padding: { top: 80, bottom: 80, right: 80, left: 80 + panelPadding().left }, maxZoom: 18, duration: 600 });
    });
    clusters.push(new maplibregl.Marker({ element: el }).setLngLat(bounds.getCenter()).addTo(m));
  });
}

/** En escritorio el panel flotante tapa la izquierda del mapa: se desplaza el centro. */
// El panel ya no tapa el mapa (va en su propia columna), así que no hace falta margen.
function panelPadding() {
  return { top: 0, bottom: 0, right: 0, left: 0 };
}

/**
 * Pasa el estilo de OpenFreeMap a las tintas de Mapin (DESIGN.md): papel blanco, agua verde claro,
 * parques amarillo cartel, calles blancas con borde gris y rótulos en tinta azul marino.
 */
export function inkStyle(m: maplibregl.Map) {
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
  route: { slug: string; n: number }[] | null,
) {
  const num = new Map(route?.map((r) => [r.slug, r.n]));
  for (const [slug, { el }] of markers) {
    const n = num.get(slug);
    el.dataset.visited = String(visited.has(slug));
    el.dataset.selected = String(selected === slug);
    el.dataset.stop = n ? String(n) : "";
    const numbered = n && !visited.has(slug);
    el.innerHTML = visited.has(slug)
      ? CHECK
      : numbered
        ? String(n)
        : iconSvg((el.dataset.group || null) as CategoryGroup | null, 15);
    // El nombre accesible empieza por lo que se ve (el número), como pide WCAG 2.5.3.
    el.setAttribute("aria-label", numbered ? `${n}. ${el.dataset.name}` : (el.dataset.name ?? ""));
  }
}

const ROUTE_ID = "mapin-ruta";

/** Dibuja (o quita) la línea discontinua que une las paradas, por debajo de los pines. */
function drawRoute(m: maplibregl.Map, route: { location: { lat: number; lng: number } }[] | null) {
  const data: GeoJSON.Feature<GeoJSON.LineString> = {
    type: "Feature",
    properties: {},
    geometry: { type: "LineString", coordinates: (route ?? []).map((r) => [r.location.lng, r.location.lat]) },
  };
  const src = m.getSource(ROUTE_ID) as maplibregl.GeoJSONSource | undefined;
  if (src) src.setData(data);
  else {
    m.addSource(ROUTE_ID, { type: "geojson", data });
    m.addLayer({
      id: ROUTE_ID,
      type: "line",
      source: ROUTE_ID,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#293241", "line-width": 3, "line-dasharray": [1.5, 1.8], "line-opacity": 0.8 },
    });
  }
}
