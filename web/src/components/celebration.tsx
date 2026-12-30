"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useAppText } from "@/i18n/app";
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
    color: ["#00ac8d", "#ebbc2e", "#2f80ed", "#293241"][i % 4],
  };
});

/** Sello que cae sobre la cartilla y, si toca, "¡Has completado el Centro!" y subida de nivel. */
export function CelebrationOverlay() {
  const { celebration, dismissCelebration, progress, account, catalog, visited } = usePassport();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const t = useAppText();
  const dismissRef = useRef(dismissCelebration);
  useEffect(() => {
    dismissRef.current = dismissCelebration;
  });
  // Con prefers-reduced-motion: sin muelles, giros ni escalados; solo fundido.
  const reduce = useReducedMotion();
  const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.15 } };
  const big = celebration && (celebration.completed.length > 0 || celebration.levelUp);
  const collection = celebration?.completed[0];

  const stampCenter = collection ? collection.name : celebration ? shortName(celebration.placeName, celebration.placeSlug) : "";

  // Barrio del sitio recién sellado y el siguiente sitio sin sellar (primero en ese barrio).
  const hoodStat = celebration
    ? progress.collections.find((c) => c.collection.kind === "neighborhood" && c.collection.places.includes(celebration.placeSlug))
    : undefined;
  const nextSlug = celebration
    ? (hoodStat?.collection.places.find((s) => !visited.has(s)) ??
      catalog.places.find((p) => p.location && p.status === "published" && !visited.has(p.slug))?.slug)
    : undefined;
  const next = nextSlug ? catalog.places.find((p) => p.slug === nextSlug) : undefined;

  useEffect(() => {
    if (!celebration) return;
    const prev = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => titleRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismissRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [celebration]);

  return (
    <AnimatePresence>
      {celebration && (
        <motion.div
          key="celebration"
          role="dialog"
          aria-modal="true"
          aria-labelledby="celebracion-titulo"
          className="fixed inset-0 z-50 flex items-end justify-center bg-noche/60 p-3 backdrop-blur-[2px] sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
          onClick={dismissCelebration}
        >
          <motion.div
            className="w-full max-w-sm overflow-visible rounded-2xl bg-white px-6 pt-6 pb-5 text-center text-noche shadow-[0_30px_80px_-20px_rgb(41_50_65/0.6)]"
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
                      <path d="M0 0h10L5 9z" fill={c.color} stroke="#293241" strokeWidth="0.6" />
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
                  ring={collection ? `${t.celebration.complete} ★ ${catalog.city.name}` : catalog.city.name}
                  center={stampCenter}
                  seed={stampCenter}
                  className="size-full"
                />
              </motion.div>
            </div>

            {collection ? (
              <>
                <h2 id="celebracion-titulo" ref={titleRef} tabIndex={-1} className="slab text-[32px] leading-tight !outline-none">
                  {t.celebration.completed(collection.name)}
                </h2>
                <p className="mt-2 text-[17px] text-niebla">
                  {t.celebration.allStamped(collection.places.length)}
                </p>
              </>
            ) : (
              <>
                <h2 id="celebracion-titulo" ref={titleRef} tabIndex={-1} className="slab text-[32px] leading-tight !outline-none">
                  {celebration.placeName}
                </h2>
                <p className="mt-2 text-[17px] text-niebla">
                  {t.celebration.newStamp(progress.stamps, progress.totalStamps)}
                </p>
                {hoodStat && (
                  <div className="mt-4 text-left">
                    <p className="flex justify-between text-[14px] font-bold">
                      <span>{hoodStat.collection.name}</span>
                      <span className="tabular-nums text-marca-texto">
                        {hoodStat.done} {t.celebration.of} {hoodStat.total}
                      </span>
                    </p>
                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-menta">
                      <motion.div
                        className="h-full rounded-full bg-marca"
                        initial={{ width: `${((hoodStat.done - 1) / hoodStat.total) * 100}%` }}
                        animate={{ width: `${(hoodStat.done / hoodStat.total) * 100}%` }}
                        transition={{ delay: reduce ? 0 : 0.5, duration: reduce ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </div>
                    <p className="mt-1.5 text-[14px] text-gris">
                      {hoodStat.total - hoodStat.done > 0
                        ? t.celebration.left(hoodStat.total - hoodStat.done)
                        : t.celebration.hoodDone}
                    </p>
                  </div>
                )}
              </>
            )}

            {celebration.levelUp && (
              <motion.p
                className="mt-4 rounded-md bg-menta px-4 py-3 text-[17px] leading-snug font-bold"
                {...(reduce
                  ? fade
                  : { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.55, duration: 0.25 } })}
              >
                {t.celebration.levelUp(celebration.levelUp.name, celebration.levelUp.unlocks.toLowerCase())}
              </motion.p>
            )}

            <div className="mt-6 flex flex-col gap-2.5">
              {collection && account !== "email" && (
                <Link href="/es/login?motivo=barrio" className="btn-primary" onClick={dismissCelebration}>
                  {t.celebration.createAccount}
                </Link>
              )}
              {big && (
                <Link
                  href="/cartilla"
                  className={collection && account !== "email" ? "btn-outline text-tinta" : "btn-primary"}
                  onClick={dismissCelebration}
                >
                  {t.celebration.seeStamps}
                </Link>
              )}
              {next && !(collection && account !== "email") && (
                <Link
                  href={`/mapa?lugar=${next.slug}`}
                  className={big ? "btn-outline" : "btn-primary"}
                  onClick={dismissCelebration}
                >
                  {t.celebration.next(shortName(next.name, next.slug))}
                </Link>
              )}
              <button type="button" className="btn min-h-11 text-noche underline" onClick={dismissCelebration}>
                {t.celebration.keepExploring}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
