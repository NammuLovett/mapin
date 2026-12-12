"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { es } from "@/i18n/es";
import { usePassport } from "./passport-provider";

/** Sello que cae sobre la cartilla y, si toca, "¡Has completado el Centro!" y subida de nivel. */
export function CelebrationOverlay() {
  const { celebration, dismissCelebration, progress, account } = usePassport();
  // Con prefers-reduced-motion: sin muelles, giros ni escalados; solo fundido.
  const reduce = useReducedMotion();
  const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.15 } };
  const big = celebration && (celebration.completed.length > 0 || celebration.levelUp);
  const collection = celebration?.completed[0];

  return (
    <AnimatePresence>
      {celebration && (
        <motion.div
          key="celebration"
          role="dialog"
          aria-modal="true"
          aria-label="Nuevo sello"
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={dismissCelebration}
        >
          <motion.div
            className="card w-full max-w-sm bg-cream p-6 text-center"
            {...(reduce
              ? fade
              : {
                  initial: { y: 80, scale: 0.9 },
                  animate: { y: 0, scale: 1 },
                  exit: { y: 80, opacity: 0 },
                  transition: { type: "spring" as const, stiffness: 260, damping: 22 },
                })}
            onClick={(e) => e.stopPropagation()}
          >
            <motion.div
              aria-hidden="true"
              className="mx-auto mb-4 grid size-28 place-items-center rounded-full border-[3px] border-ink shadow-[3px_3px_0_#141414]"
              style={{ background: collection?.color ?? "#00A887" }}
              {...(reduce
                ? fade
                : {
                    initial: { rotate: -25, scale: 2.2, opacity: 0 },
                    animate: { rotate: -8, scale: 1, opacity: 1 },
                    transition: { type: "spring" as const, stiffness: 300, damping: 14, delay: 0.15 },
                  })}
            >
              <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
            </motion.div>

            {collection ? (
              <>
                <p className="text-sm font-bold uppercase tracking-wide text-pine">{collection.name}</p>
                <h2 className="mt-1 text-3xl font-extrabold leading-tight">¡Has completado {collection.name}!</h2>
                <p className="mt-2 font-hand text-xl text-muted">
                  {collection.places.length} de {collection.places.length} sitios.
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-bold uppercase tracking-wide text-pine">Nuevo sello</p>
                <h2 className="mt-1 text-2xl font-extrabold leading-tight">{celebration.placeName}</h2>
                <p className="mt-2 font-hand text-xl text-muted">
                  Llevas {progress.stamps} de {progress.totalStamps}. Te faltan {progress.totalStamps - progress.stamps}.
                </p>
              </>
            )}

            {celebration.levelUp && (
              <motion.p
                className="mt-4 rounded-2xl border-2 border-ink bg-sun px-4 py-3 font-bold"
                {...(reduce ? fade : { initial: { scale: 0.6, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { delay: 0.5 } })}
              >
                ¡Subes a {celebration.levelUp.name}! Desbloqueas: {celebration.levelUp.unlocks.toLowerCase()}.
              </motion.p>
            )}

            <div className="mt-6 flex flex-col gap-3">
              {collection && account !== "email" && (
                <Link href="/es/login?motivo=barrio" className="btn-primary" onClick={dismissCelebration}>
                  {es.app.createAccountAfterNeighborhood}
                </Link>
              )}
              {big && (
                <Link href="/cartilla" className="btn-sun" onClick={dismissCelebration}>
                  Ver mi cartilla
                </Link>
              )}
              <button type="button" className="btn-ghost" onClick={dismissCelebration}>
                Seguir explorando
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
