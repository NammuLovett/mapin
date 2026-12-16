"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Gráficas sencillas en SVG, sin librerías: una sola serie en verde Mapin.
 * Barras finas con 2 px de aire, extremo redondeado de 4 px, rejilla discreta y aviso al pasar por encima.
 */

export interface Bar {
  key: string;
  /** Etiqueta corta del eje (puede ir vacía para no saturar). */
  axis: string;
  /** Texto completo del aviso y para lectores de pantalla. */
  label: string;
  value: number;
  /** Texto del valor ya formateado. */
  display: string;
}

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

/** Columnas verticales (compras por día o por semana). */
export function ColumnChart({ bars, height = 200, title }: { bars: Bar[]; height?: number; title: string }) {
  const [hover, setHover] = useState<number | null>(null);
  // El ancho del dibujo sigue al de la tarjeta: así el texto del eje no se encoge en el móvil.
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(640);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const max = niceMax(Math.max(...bars.map((b) => b.value)));
  const H = height;
  const padL = 36;
  const padB = 26;
  const plotW = W - padL - 4;
  const plotH = H - padB - 8;
  const slot = plotW / bars.length;
  const bw = Math.max(2, slot - 2);
  const ticks = [0, max / 2, max];
  const y = (v: number) => 8 + plotH - (v / max) * plotH;
  const h = hover !== null ? bars[hover] : null;

  return (
    <div ref={box} className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={title} onMouseLeave={() => setHover(null)}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={padL} x2={W - 4} y1={y(v)} y2={y(v)} stroke="#ececec" strokeWidth="1" />
            <text x={padL - 6} y={y(v) + 4} textAnchor="end" fontSize="12" fill="#555555">
              {Math.round(v)}
            </text>
          </g>
        ))}
        {bars.map((b, i) => {
          const x = padL + i * slot + 1;
          const top = y(b.value);
          const bh = 8 + plotH - top;
          const r = Math.min(4, bw / 2, bh);
          return (
            <g key={b.key}>
              {bh > 0 && (
                <path
                  d={`M${x},${8 + plotH} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${8 + plotH} Z`}
                  fill={hover === i ? "#00866e" : "#00ac8d"}
                />
              )}
              {b.axis && (
                <text x={x + bw / 2} y={H - 8} textAnchor="middle" fontSize="12" fill="#555555">
                  {b.axis}
                </text>
              )}
              {/* Zona de puntero más ancha que la barra. */}
              <rect
                x={padL + i * slot}
                y={8}
                width={slot}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                tabIndex={-1}
              >
                <title>{`${b.label}: ${b.display}`}</title>
              </rect>
            </g>
          );
        })}
      </svg>
      {h && (
        <div
          className="pointer-events-none absolute top-0 rounded-md bg-noche px-2.5 py-1.5 text-[14px] text-white shadow"
          style={{ left: `${((padL + hover! * slot + slot / 2) / W) * 100}%`, transform: "translateX(-50%)" }}
        >
          <span className="block font-bold whitespace-nowrap">{h.label}</span>
          <span className="block whitespace-nowrap tabular-nums">{h.display}</span>
        </div>
      )}
    </div>
  );
}

/** Barras horizontales con el valor escrito al lado (tipos de comercio, embudo). */
export function BarList({ bars, highlight }: { bars: Bar[]; highlight?: string }) {
  const max = Math.max(...bars.map((b) => b.value), 1);
  return (
    <ul className="flex flex-col gap-2.5">
      {bars.map((b) => (
        <li key={b.key} className="grid grid-cols-[minmax(7rem,10rem)_1fr] items-center gap-3 text-[14px] text-noche sm:text-[15px]">
          <span className={b.key === highlight ? "font-black" : "font-bold"}>{b.label}</span>
          <span className="flex items-center gap-2" title={`${b.label}: ${b.display}`}>
            <span
              className={`h-4 rounded-r-[4px] ${b.key === highlight ? "bg-marca-boton" : "bg-marca"}`}
              style={{ width: `${Math.max(1, (b.value / max) * 100) * 0.78}%` }}
              aria-hidden="true"
            />
            <span className="tabular-nums whitespace-nowrap">{b.display}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
