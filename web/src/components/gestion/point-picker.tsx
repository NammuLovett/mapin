"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { inkStyle } from "@/components/map-view";

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

const CIRCLE = "gestion-radio";
const ORIGIN = "gestion-origen";

/** Polígono de un círculo de `r` metros alrededor del punto (48 lados bastan a esta escala). */
function circle(lng: number, lat: number, r: number): GeoJSON.Feature<GeoJSON.Polygon> {
  const pts: [number, number][] = [];
  const dLat = r / 111_320;
  const dLng = r / (111_320 * Math.cos((lat * Math.PI) / 180));
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * 2 * Math.PI;
    pts.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)]);
  }
  return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [pts] } };
}

/**
 * Mapa para colocar un sitio: pin que se arrastra (o se mueve con las flechas), clic en el mapa para
 * llevarlo ahí, círculo con el radio de sellado y un punto gris donde estaba guardado.
 */
export function PointPicker({
  value,
  origin,
  radius,
  center,
  zoom,
  disabled,
  label,
  pinLabel,
  onChange,
  onTilesFailed,
}: {
  value: { lat: number; lng: number } | null;
  origin: { lat: number; lng: number } | null;
  radius: number;
  center: [number, number];
  zoom: number;
  disabled: boolean;
  label: string;
  pinLabel: string;
  onChange: (p: { lat: number; lng: number }) => void;
  onTilesFailed: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const marker = useRef<maplibregl.Marker | null>(null);
  const [ready, setReady] = useState(false);
  const change = useRef(onChange);
  const failed = useRef(onTilesFailed);
  const off = useRef(disabled);
  useEffect(() => {
    change.current = onChange;
    failed.current = onTilesFailed;
    off.current = disabled;
  });

  useEffect(() => {
    if (!box.current) return;
    const start = value ?? origin;
    const m = new maplibregl.Map({
      container: box.current,
      style: STYLE_URL,
      center: start ? [start.lng, start.lat] : center,
      zoom: start ? 16.5 : zoom,
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false,
    });
    m.touchZoomRotate.disableRotation();
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    let tilesOk = false;
    m.on("error", () => {
      if (!tilesOk) failed.current();
    });
    m.on("load", () => {
      tilesOk = true;
      inkStyle(m);
      m.addSource(CIRCLE, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: CIRCLE, type: "fill", source: CIRCLE, paint: { "fill-color": "#00ac8d", "fill-opacity": 0.16 } });
      m.addLayer({ id: `${CIRCLE}-borde`, type: "line", source: CIRCLE, paint: { "line-color": "#00866e", "line-width": 2, "line-dasharray": [2, 1.5] } });
      m.addSource(ORIGIN, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({
        id: ORIGIN,
        type: "circle",
        source: ORIGIN,
        paint: { "circle-radius": 6, "circle-color": "#7d7d7d", "circle-stroke-color": "#ffffff", "circle-stroke-width": 2 },
      });
      setReady(true);
    });
    m.on("click", (e) => {
      if (off.current) return;
      change.current({ lat: +e.lngLat.lat.toFixed(6), lng: +e.lngLat.lng.toFixed(6) });
    });

    const el = document.createElement("button");
    el.type = "button";
    el.className = "mapin-marker";
    el.dataset.selected = "true";
    el.setAttribute("aria-label", pinLabel);
    el.innerHTML =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="#00ac8d" aria-hidden="true"><circle cx="12" cy="12" r="7"/></svg>';
    el.addEventListener("keydown", (ev) => {
      if (off.current) return;
      const step = ev.shiftKey ? 0.0005 : 0.00005; // ~50 m o ~5 m
      const p = marker.current?.getLngLat();
      if (!p) return;
      const d = { ArrowUp: [step, 0], ArrowDown: [-step, 0], ArrowLeft: [0, -step], ArrowRight: [0, step] }[ev.key];
      if (!d) return;
      ev.preventDefault();
      change.current({ lat: +(p.lat + d[0]).toFixed(6), lng: +(p.lng + d[1]).toFixed(6) });
    });
    const mk = new maplibregl.Marker({ element: el, draggable: true });
    mk.on("dragend", () => {
      const p = mk.getLngLat();
      change.current({ lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) });
    });
    marker.current = mk;
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
    // El mapa se monta una vez; lo demás se sincroniza abajo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current;
    const mk = marker.current;
    if (!m || !mk) return;
    mk.setDraggable(!disabled);
    if (value) {
      mk.setLngLat([value.lng, value.lat]).addTo(m);
      if (!m.getBounds().contains([value.lng, value.lat])) m.easeTo({ center: [value.lng, value.lat], duration: 300 });
    } else mk.remove();
    if (!ready) return;
    (m.getSource(CIRCLE) as maplibregl.GeoJSONSource | undefined)?.setData(
      value ? circle(value.lng, value.lat, radius) : { type: "FeatureCollection", features: [] },
    );
    const showOrigin = origin && value && (origin.lat !== value.lat || origin.lng !== value.lng);
    (m.getSource(ORIGIN) as maplibregl.GeoJSONSource | undefined)?.setData(
      showOrigin
        ? { type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [origin.lng, origin.lat] } }
        : { type: "FeatureCollection", features: [] },
    );
  }, [value, origin, radius, disabled, ready]);

  return <div ref={box} role="region" aria-label={label} className="h-72 w-full overflow-hidden rounded-[18px] bg-menta sm:h-96" />;
}
