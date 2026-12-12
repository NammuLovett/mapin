"use client";

import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import type { RefObject } from "react";

const INK = "#293241";
const GREEN = "#00ac8d";
const MINT = "#e1f9f4";
const SUN = "#ebbc2e";
const SEA = "#2f80ed";

/**
 * Ceuta vista desde el mar, a pantalla completa (como los paisajes de las portadas Travel de referencia),
 * dibujada a línea como los mapas de USE-IT: casas blancas con contorno azul noche, las Murallas con su
 * foso, el Monte Hacho con el faro, y Jebel Musa al fondo. Cada capa se mueve a su ritmo al bajar.
 * Los pines caen sobre los sitios de la portada. Con calma (movimiento reducido o pausa) todo queda quieto.
 */
export function CeutaScene({
  target,
  calm,
  reduce,
  stamp,
}: {
  target: RefObject<HTMLElement | null>;
  calm: boolean;
  reduce: boolean;
  /** Texto del sello que cae junto a un pin (el momento de juego de la portada). */
  stamp: string;
}) {
  const fid = "mano";
  const { scrollYProgress } = useScroll({ target, offset: ["start start", "end start"] });
  const far = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, 40]);
  const mid = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, 90]);
  const near = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, 150]);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* Cielo */}
      <div className="absolute inset-0 bg-gradient-to-b from-white via-white to-menta" />
      {/* Móvil: la escena ocupa la mitad de abajo y se ve la ciudad y el Hacho. Escritorio: casi todo el alto;
          el Estrecho y Jebel Musa quedan a la izquierda, detrás del texto, y la ciudad a la derecha. */}
      <svg className="absolute inset-x-0 bottom-0 h-[54%] w-full sm:h-[56%] lg:h-[80%]" viewBox="0 0 1600 640" preserveAspectRatio="xMaxYMax slice">
        <defs>
          {/* Trazo con temblor de dibujo a mano */}
          <filter id={fid} x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="7" />
            <feDisplacementMap in="SourceGraphic" scale="3.2" />
          </filter>
        </defs>

        {/* Sol */}
        <circle cx="905" cy="150" r="58" fill={SUN} opacity="0.9" />
        <circle cx="905" cy="150" r="80" fill="none" stroke={SUN} strokeWidth="3" strokeDasharray="4 12" opacity="0.7" />

        {/* Jebel Musa, al otro lado del Estrecho */}
        <Layer y={far}>
          <path d="M-20 330 C 120 250 210 170 300 190 C 360 205 400 150 470 140 C 560 128 620 230 700 260 C 760 282 820 300 900 318 L 900 470 L -20 470 Z" fill={GREEN} opacity="0.16" />
        </Layer>

        {/* Monte Hacho con el faro de Punta Almina */}
        <Layer y={mid}>
          <g filter={`url(#${fid})`}>
            <path d="M960 430 C 1040 330 1120 250 1230 232 C 1330 216 1420 262 1500 300 C 1550 324 1590 350 1640 372 L 1640 470 L 960 470 Z" fill={MINT} stroke={INK} strokeWidth="3" />
            <path d="M1010 420 C 1080 360 1150 300 1240 286 C 1330 272 1420 312 1520 348" fill="none" stroke={GREEN} strokeWidth="3" strokeDasharray="2 10" strokeLinecap="round" />
            {/* Fortaleza en la cima */}
            <path d="M1190 240 h70 v-26 h-12 v10 h-10 v-10 h-12 v10 h-12 v-10 h-12 v10 h-12 Z" fill="#fff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            {/* Faro */}
            <path d="M1548 330 l6 -62 h14 l6 62 Z" fill="#fff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <rect x="1550" y="256" width="22" height="14" rx="3" fill={SUN} stroke={INK} strokeWidth="3" />
            {/* Árboles */}
            {[1060, 1100, 1300, 1360, 1430].map((x, i) => (
              <g key={x} transform={`translate(${x} ${330 - (i % 2) * 16})`}>
                <path d="M0 0 v18" stroke={INK} strokeWidth="3" strokeLinecap="round" />
                <circle cx="0" cy="-6" r="13" fill={GREEN} stroke={INK} strokeWidth="3" />
              </g>
            ))}
          </g>
        </Layer>

        {/* La ciudad: casas blancas dibujadas a línea, catedral, santuario y las Murallas con su foso */}
        <Layer y={mid}>
          <g filter={`url(#${fid})`} stroke={INK} strokeWidth="3" strokeLinejoin="round" transform={`translate(${CITY_X} 0)`}>
            {HOUSES.map(([x, w, h], i) => (
              <g key={i}>
                <rect x={x} y={470 - h} width={w} height={h} fill="#fff" />
                {Array.from({ length: Math.max(1, Math.floor(w / 26)) }, (_, k) => (
                  <rect key={k} x={x + 9 + k * 26} y={470 - h + 14} width="10" height="13" rx="2" fill={i % 3 === 0 ? MINT : "#fff"} strokeWidth="2.4" />
                ))}
              </g>
            ))}
            {/* Catedral con cúpula */}
            <rect x="520" y="330" width="96" height="140" fill="#fff" />
            <path d="M532 330 a36 36 0 0 1 72 0 Z" fill={MINT} />
            <path d="M568 294 v-18 M560 284 h16" fill="none" strokeLinecap="round" />
            <rect x="620" y="290" width="34" height="180" fill="#fff" />
            <path d="M620 290 l17 -30 l17 30" fill={SUN} />
            {/* Murallas Reales y foso de San Felipe */}
            <path d="M330 470 v-70 h22 v12 h16 v-12 h22 v12 h16 v-12 h22 v12 h16 v-12 h22 v70 Z" fill="#fff" />
            <path d="M300 470 h220" stroke={SEA} strokeWidth="9" opacity="0.45" strokeLinecap="round" />
          </g>
        </Layer>

        {/* Mar con olas que se mueven */}
        <Layer y={near}>
          <rect x="-20" y="466" width="1660" height="200" fill={SEA} opacity="0.14" />
          <motion.g
            animate={calm ? undefined : { x: [0, -120] }}
            transition={{ duration: 9, repeat: Infinity, ease: "linear" }}
          >
            {[500, 540, 584].map((y, r) => (
              <path
                key={y}
                d={wave(y, r)}
                fill="none"
                stroke={r === 1 ? GREEN : SEA}
                strokeWidth="3"
                strokeLinecap="round"
                opacity={0.55 - r * 0.12}
              />
            ))}
          </motion.g>
          {/* Ferry cruzando el Estrecho */}
          <motion.g
            filter={`url(#${fid})`}
            initial={{ x: 200 }}
            animate={calm ? undefined : { x: [200, 420, 200] }}
            transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
          >
            <path d="M700 520 h150 l-18 26 h-114 Z" fill="#fff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <rect x="730" y="496" width="80" height="24" rx="4" fill={MINT} stroke={INK} strokeWidth="3" />
            <path d="M790 496 v-16 h14 v16" fill={GREEN} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          </motion.g>
        </Layer>

        {/* Pines que caen sobre los sitios y el sello que cae junto a la fortaleza del Hacho */}
        <Layer y={mid}>
          {PIN_SPOTS.map((p, i) => (
            <g key={p.x} className="entra-cae" style={{ "--d": `${0.5 + i * 0.18}s` } as React.CSSProperties}>
              <g transform={`translate(${p.x} ${p.y})`}>
                <path d="M0 0 C -6 -14 -20 -22 -20 -36 a20 20 0 0 1 40 0 C 20 -22 6 -14 0 0 Z" fill={i === 0 ? GREEN : "#fff"} stroke={INK} strokeWidth="3" />
                <circle cy="-36" r="7" fill={i === 0 ? "#fff" : GREEN} />
              </g>
            </g>
          ))}
          <g transform={`translate(${PIN_SPOTS[3].x + 40} ${PIN_SPOTS[3].y - 130})`}>
            <g className="entra-sello" style={{ "--d": "1.4s" } as React.CSSProperties}>
              <rect x="-8" y="-8" width={stamp.length * 13 + 76} height="64" rx="16" fill="#fff" stroke={INK} strokeWidth="3" />
              <circle cx="24" cy="24" r="20" fill={GREEN} />
              <path d="M14 25l7 7 13-14" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
              <text x="54" y="33" fontSize="24" fontWeight="900" fill={INK}>{stamp}</text>
            </g>
          </g>
        </Layer>
      </svg>

    </div>
  );
}

function Layer({ y, children }: { y: MotionValue<number>; children: React.ReactNode }) {
  return <motion.g style={{ y }}>{children}</motion.g>;
}

function wave(y: number, row: number) {
  let d = `M${-40 + row * 30} ${y}`;
  for (let x = -40 + row * 30; x < 1800; x += 60) d += ` q 15 -10 30 0 t 30 0`;
  return d;
}

// [x, ancho, alto] de las casas de la ciudad
// La ciudad va desplazada a la derecha para dejar el Estrecho libre detrás del texto.
const CITY_X = 300;
const HOUSES: [number, number, number][] = [
  [400, 60, 58], [466, 50, 84], [660, 64, 102], [728, 80, 72],
  [812, 58, 118], [874, 74, 84], [952, 60, 64],
];

// Murallas Reales, catedral, el puerto y el Monte Hacho
const PIN_SPOTS = [
  { x: 392 + CITY_X, y: 380 },
  { x: 586 + CITY_X, y: 250 },
  { x: 846 + CITY_X, y: 340 },
  { x: 1226, y: 196 },
];
