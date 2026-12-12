"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { es } from "@/i18n/es";
import { shortName } from "@/lib/stamp-name";
import { usePassport } from "./passport-provider";
import { Stamp } from "./stamp";

const CONFETTI = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2 + 0.3;
  const d = 110 + (i % 3) * 28;
  return {
    x: Math.round(Math.cos(a) * d),
    y: Math.round(Math.sin(a) * d * 0.8),
    r: (i % 2 ? 1 : -1) * (120 + i * 20),
    color: ["#ff4f9a", "#12b76a", "#ffe600", "#0e2a47"][i % 4],
  };
});

/** Sello que cae sobre la cartilla y, si toca, "¡Has completado el Centro!" y subida de nivel. */
export function CelebrationOverlay() {
  const { celebration, dismissCelebration, progress, account, catalog } = usePassport();
  // Con prefers-reduced-motion: sin muelles, giros ni escalados; solo fundido.
  const reduce = useReducedMotion();
  const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.15 } };
  const big = celebration && (celebration.completed.length > 0 || celebration.levelUp);
  const collection = celebration?.completed[0];

  const stampCenter = collection ? collection.name : celebration ? shortName(celebration.placeName) : "";

  return (
    <AnimatePresence>
      {celebration && (
        <motion.div
          key="celebration"
          role="dialog"
          aria-modal="true"
          aria-labelledby="celebracion-titulo"
          className="fixed inset-0 z-50 flex items-end justify-center bg-tinta/60 p-3 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
          onClick={dismissCelebration}
        >
          <motion.div
            className="w-full max-w-sm overflow-visible rounded-[22px] border-[3px] border-tinta bg-papel px-6 pt-6 pb-5 text-center text-tinta"
            {...(reduce
              ? fade
              : {
                  initial: { y: 60, opacity: 0 },
                  animate: { y: 0, opacity: 1 },
                  exit: { y: 40, opacity: 0, transition: { duration: 0.15 } },
                  transition: { duration: 0.28, ease: [0.32, 0.72, 0, 1] as const },
                })}
            onClick={(e) => e.stopPropagation()}
          >
            {/* El sello cae: escala desde arriba, gira y se asienta con un muelle corto. */}
            <div className="relative mx-auto mb-3 size-40">
              {/* Barrio completo: salta un puñado de banderines, una sola vez (momento de juego). */}
              {!reduce && collection && (
                <span aria-hidden="true" className="pointer-events-none absolute inset-0">
                  {CONFETTI.map((c, i) => (
                    <motion.svg
                      key={i}
                      viewBox="0 0 10 10"
                      className="absolute top-1/2 left-1/2 -mt-2 -ml-2 size-4"
                      initial={{ x: 0, y: 0, opacity: 0, rotate: 0, scale: 0.6 }}
                      animate={{ x: c.x, y: c.y, opacity: [0, 1, 1, 0], rotate: c.r, scale: 1 }}
                      transition={{ duration: 1.1, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <path d="M0 0h10L5 9z" fill={c.color} stroke="#0e2a47" strokeWidth="0.8" />
                    </motion.svg>
                  ))}
                </span>
              )}
              {!reduce && (
                <motion.span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full border-4 border-rosa"
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: [0.9, 1.25], opacity: [0, 0.5, 0] }}
                  transition={{ duration: 0.45, delay: 0.32, ease: "easeOut" }}
                />
              )}
              <motion.div
                className="size-full"
                {...(reduce
                  ? fade
                  : {
                      initial: { scale: 1.7, rotate: -24, opacity: 0 },
                      animate: { scale: 1, rotate: 0, opacity: 1 },
                      transition: { type: "spring" as const, stiffness: 520, damping: 22, mass: 0.9, delay: 0.12 },
                    })}
              >
                <Stamp
                  ring={collection ? `Completo ★ ${catalog.city.name}` : catalog.city.name}
                  center={stampCenter}
                  seed={stampCenter}
                  className="size-full"
                />
              </motion.div>
            </div>

            {collection ? (
              <>
                <h2 id="celebracion-titulo" className="slab text-[34px]">
                  ¡Has completado {collection.name}!
                </h2>
                <p className="mt-2 text-[17px] text-niebla">
                  {collection.places.length} de {collection.places.length} sitios sellados.
                </p>
              </>
            ) : (
              <>
                <h2 id="celebracion-titulo" className="slab text-[34px]">
                  {celebration.placeName}
                </h2>
                <p className="mt-2 text-[17px] text-niebla">
                  Sello nuevo. Llevas {progress.stamps} de {progress.totalStamps}.
                </p>
              </>
            )}

            {celebration.levelUp && (
              <motion.p
                className="mt-4 rounded-[14px] bg-cartel px-4 py-3 text-[17px] leading-snug font-bold"
                {...(reduce
                  ? fade
                  : { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.55, duration: 0.25 } })}
              >
                ¡Subes a {celebration.levelUp.name}! Desbloqueas: {celebration.levelUp.unlocks.toLowerCase()}.
              </motion.p>
            )}

            <div className="mt-6 flex flex-col gap-2.5">
              {collection && account !== "email" && (
                <Link href="/es/login?motivo=barrio" className="btn-primary" onClick={dismissCelebration}>
                  {es.app.createAccountAfterNeighborhood}
                </Link>
              )}
              {big && (
                <Link
                  href="/cartilla"
                  className={collection && account !== "email" ? "btn-outline text-tinta" : "btn-primary"}
                  onClick={dismissCelebration}
                >
                  Ver mi cartilla
                </Link>
              )}
              <button type="button" className="btn min-h-11 text-tinta underline" onClick={dismissCelebration}>
                Seguir explorando
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
