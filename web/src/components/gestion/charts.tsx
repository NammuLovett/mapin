"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Gráficas en SVG sin librerías, con el mismo dibujo que el panel de la Cámara: una sola serie en verde
 * Mapin, barras finas con 2 px de aire y extremo redondeado de 4 px, rejilla discreta y aviso al pasar.
 * Valor null = casilla oculta por tener menos de k personas: se pinta un tope gris en la base.
 */

export interface Bar {
  key: string;
  /** Etiqueta corta del eje (vacía para no saturar). */
  axis: string;
  /** Texto completo del aviso y para lectores de pantalla. */
  label: string;
  value: number | null;
  display: string;
}

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

const fmt = (v: number) => new Intl.NumberFormat("es-ES").format(Math.round(v));

export function ColumnChart({ bars, height = 220, title }: { bars: Bar[]; height?: number; title: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(640);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const max = niceMax(Math.max(0, ...bars.map((b) => b.value ?? 0)));
  const H = height;
  const padL = 44;
  const padB = 26;
  const plotW = W - padL - 4;
  const plotH = H - padB - 8;
  const slot = plotW / Math.max(1, bars.length);
  const bw = Math.max(1.5, slot - 2);
  const ticks = [0, max / 2, max];
  const y = (v: number) => 8 + plotH - (v / max) * plotH;
  const h = hover !== null ? bars[hover] : null;
  // Una etiqueta del eje cada ~64 px como mínimo, para que no se monten en el móvil.
  const step = Math.max(1, Math.ceil((64 * bars.length) / plotW));

  return (
    <div ref={box} className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={title} onMouseLeave={() => setHover(null)}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={padL} x2={W - 4} y1={y(v)} y2={y(v)} stroke="#ececec" strokeWidth="1" />
            <text x={padL - 6} y={y(v) + 4} textAnchor="end" fontSize="12" fill="#555555">
              {fmt(v)}
            </text>
          </g>
        ))}
        {bars.map((b, i) => {
          const x = padL + i * slot + 1;
          const hidden = b.value === null;
          const top = hidden ? 8 + plotH - 6 : y(b.value!);
          const bh = 8 + plotH - top;
          const r = Math.min(4, bw / 2, bh);
          return (
            <g key={b.key}>
              {bh > 0 && (
                <path
                  d={`M${x},${8 + plotH} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${8 + plotH} Z`}
                  fill={hidden ? "#7d7d7d" : hover === i ? "#00866e" : "#00ac8d"}
                />
              )}
              {b.axis && i % step === 0 && (
                <text x={x + bw / 2} y={H - 8} textAnchor="middle" fontSize="12" fill="#555555">
                  {b.axis}
                </text>
              )}
              <rect x={padL + i * slot} y={8} width={slot} height={plotH} fill="transparent" onMouseEnter={() => setHover(i)}>
                <title>{`${b.label}: ${b.display}`}</title>
              </rect>
            </g>
          );
        })}
      </svg>
      {h && (
        <div
          className="pointer-events-none absolute top-0 rounded-md bg-noche px-2.5 py-1.5 text-[14px] text-white shadow"
          style={{ left: `${Math.min(85, Math.max(15, ((padL + hover! * slot + slot / 2) / W) * 100))}%`, transform: "translateX(-50%)" }}
        >
          <span className="block font-bold whitespace-nowrap">{h.label}</span>
          <span className="block whitespace-nowrap tabular-nums">{h.display}</span>
        </div>
      )}
    </div>
  );
}

/** Barras horizontales con el valor escrito al lado. */
export function BarList({ bars, labelWidth = "minmax(5.5rem,38%)" }: { bars: Bar[]; labelWidth?: string }) {
  const max = Math.max(1, ...bars.map((b) => b.value ?? 0));
  return (
    <ul className="flex flex-col gap-2.5">
      {bars.map((b) => (
        <li key={b.key} className="grid items-center gap-3 text-[14px] text-noche sm:text-[15px]" style={{ gridTemplateColumns: `${labelWidth} 1fr` }}>
          <span className="truncate font-bold" title={b.label}>
            {b.label}
          </span>
          <span className="flex items-center gap-2" title={`${b.label}: ${b.display}`}>
            {b.value === null ? (
              <span className="h-4 w-1.5 rounded-r-[4px] bg-[#7d7d7d]" aria-hidden="true" />
            ) : (
              <span className="h-4 rounded-r-[4px] bg-marca" style={{ width: `${Math.max(1, (b.value / max) * 100) * 0.72}%` }} aria-hidden="true" />
            )}
            <span className={`whitespace-nowrap tabular-nums ${b.value === null ? "text-gris" : ""}`}>{b.display}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
