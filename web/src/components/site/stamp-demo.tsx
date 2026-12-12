"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import type { Dictionary } from "@/i18n";
import { Stamp, StampSlot } from "../stamp";

type Demo = Dictionary["landing"]["demo"];

/**
 * El momento de la portada: una hoja de cartilla con dos barrios sellados y el Monte Hacho
 * por sellar. Quien visita pulsa y el sello cae (el único movimiento expresivo de la página).
 */
export function StampDemo({ t }: { t: Demo }) {
  const [stamped, setStamped] = useState(false);
  const reduce = useReducedMotion();
  const [centro, puerto, hacho, campo] = t.neighborhoods;
  const done = stamped ? 3 : 2;

  return (
    <div className="relative mx-auto w-full max-w-[26rem] rotate-[-1.5deg] rounded-[18px] bg-papel p-5 text-tinta shadow-[0_18px_40px_rgb(10_20_70/0.35)] motion-reduce:rotate-0 sm:p-6">
      <div className="flex items-baseline justify-between gap-3 border-b-2 border-dashed border-tinta/25 pb-3">
        <p className="display text-[26px]">{t.title}</p>
        <p className="shrink-0 text-sm font-semibold text-niebla tabular-nums">
          {t.progress.replace("{done}", String(done)).replace("{total}", "4")}
        </p>
      </div>

      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
        <li className="flex flex-col items-center gap-1">
          <Stamp ring={t.cityWord} center={centro} className="w-full max-w-36" />
          <span className="sr-only">{centro}</span>
        </li>
        <li className="flex flex-col items-center gap-1">
          <Stamp ring={t.cityWord} center={puerto} className="w-full max-w-36" />
          <span className="sr-only">{puerto}</span>
        </li>
        <li className="relative flex flex-col items-center">
          <StampSlot label={hacho} className={`w-full max-w-36 transition-opacity duration-150 ${stamped ? "opacity-0" : ""}`} />
          <AnimatePresence>
            {stamped && (
              <motion.div
                key="hacho"
                className="absolute inset-0 flex justify-center"
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.45 }}
                animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                transition={reduce ? { duration: 0.2 } : { type: "spring", stiffness: 520, damping: 24, mass: 0.8 }}
              >
                <Stamp ring={t.cityWord} center={hacho} className="w-full max-w-36" />
              </motion.div>
            )}
          </AnimatePresence>
          <span className="sr-only">{hacho}</span>
        </li>
        <li className="flex flex-col items-center">
          <StampSlot label={campo} className="w-full max-w-36" />
          <span className="sr-only">{campo}</span>
        </li>
      </ul>

      <div className="mt-5 flex flex-col gap-3">
        <button
          type="button"
          aria-pressed={stamped}
          onClick={() => setStamped((s) => !s)}
          className={stamped ? "btn-outline text-estrecho" : "btn-primary"}
        >
          {stamped ? t.undo : t.stamp}
        </button>
        <p role="status" className="min-h-[3em] text-[15px] leading-snug text-niebla">
          {stamped ? t.stamped : t.note}
        </p>
      </div>
    </div>
  );
}
