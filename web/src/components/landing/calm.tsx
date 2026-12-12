"use client";

import { useReducedMotion } from "motion/react";
import { useLocalFlag } from "@/lib/use-local-flag";
import type { Dictionary } from "@/i18n";

/**
 * "Calma": movimiento reducido del sistema o pausa pedida con el botón de la portada.
 * Con calma, lo que se mueve en bucle (ondas, cinta, palabra que rota) se queda quieto.
 */
export function useCalm() {
  const reduce = useReducedMotion();
  const [paused] = useLocalFlag("mapin:pausa-animaciones");
  return { reduce: !!reduce, paused, calm: !!reduce || paused };
}

export function PauseMotionButton({ t }: { t: Dictionary["landing"] }) {
  const [paused, setPaused] = useLocalFlag("mapin:pausa-animaciones");
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <button
      type="button"
      aria-pressed={paused}
      onClick={() => setPaused(!paused)}
      className="fixed right-4 bottom-4 z-40 inline-flex min-h-11 items-center gap-2 rounded-md bg-white/95 px-3 text-[14px] font-bold text-noche shadow-[0_8px_24px_-10px_rgb(41_50_65/0.5)] ring-1 ring-gris-claro backdrop-blur hover:bg-menta"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        {paused ? <path d="M8 5v14l11-7z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}
      </svg>
      {paused ? t.motionPlay : t.motionPause}
    </button>
  );
}
