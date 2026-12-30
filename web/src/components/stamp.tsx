import type React from "react";
import { useId } from "react";

/** Giro estable a partir del nombre: cada sello cae torcido, pero siempre igual. */
export function stampTilt(seed: string, range = 12) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return ((Math.abs(h) % (range * 2 + 1)) - range) | 0;
}

type StampProps = {
  /** Texto que corre por el borde del sello. */
  ring: string;
  /** Texto corto del centro (una o dos palabras). */
  center: string;
  /** Semilla del giro; por defecto, el texto del borde. */
  seed?: string;
  className?: string;
  style?: React.CSSProperties;
};

/**
 * Sello de caucho en SVG (DESIGN.md §4): doble aro, texto en círculo y un desfase de 1 px
 * como en la risografía. Es decorativo: quien lo usa pone el texto accesible al lado.
 */
export function Stamp({ ring, center, seed, className = "", style }: StampProps) {
  const id = useId();
  const tilt = stampTilt(seed ?? ring);
  const words = center.split(" ");
  // El texto del borde da la vuelta entera, como en un sello de verdad.
  const ringText = `${ring} ★ `.repeat(Math.max(2, Math.round(34 / (ring.length + 3))));
  const long = center.length > 9;
  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      focusable="false"
      className={`stamp ${className}`}
      style={{ rotate: `${tilt}deg`, ...style }}
    >
      <defs>
        <path id={`${id}-arc`} d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" />
        {/* Grano de tinta: el sello no cubre del todo, como el caucho sobre papel. */}
        <filter id={`${id}-ink`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={Math.abs(tilt) + 3} result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.5 1.65" result="mask" />
          <feComposite in="SourceGraphic" in2="mask" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#${id}-ink)`}>
        <circle cx="61" cy="61" r="56" fill="none" stroke="currentColor" strokeWidth="1.2" opacity=".35" />
        <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="4.5" />
        <circle cx="60" cy="60" r="35" fill="none" stroke="currentColor" strokeWidth="2" />
        <text fill="currentColor" fontSize="11" fontWeight="700" letterSpacing=".5">
          <textPath href={`#${id}-arc`} textLength="274" lengthAdjust="spacing">
            {ringText}
          </textPath>
        </text>
        <text
          x="60"
          y={words.length > 1 ? 57 : 66}
          textAnchor="middle"
          fill="currentColor"
          fontWeight="800"
          fontSize={long ? 13 : 18}
        >
          {words.length > 1 ? (
            <>
              <tspan x="60">{words.slice(0, Math.ceil(words.length / 2)).join(" ")}</tspan>
              <tspan x="60" dy={long ? 14 : 17}>
                {words.slice(Math.ceil(words.length / 2)).join(" ")}
              </tspan>
            </>
          ) : (
            center
          )}
        </text>
      </g>
    </svg>
  );
}

/** Hueco de sello aún sin conseguir: aro discontinuo y el nombre escrito a mano. */
export function StampSlot({ label, className = "" }: { label: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`grid aspect-square place-items-center rounded-full border-[2.5px] border-dashed border-tinta/40 p-2 text-center font-hand text-[17px] leading-tight text-niebla ${className}`}
    >
      {label}
    </span>
  );
}
