"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import BlurText from "@/components/bits/BlurText";
import RotatingText from "@/components/bits/RotatingText";
import Magnet from "@/components/bits/Magnet";
import type { Dictionary } from "@/i18n";
import { useCalm } from "./calm";

// Las ondas son un canvas decorativo: llegan después de lo principal para no retrasar el LCP.
const Waves = dynamic(() => import("@/components/bits/Waves"), { ssr: false });

const EASE = [0.23, 1, 0.32, 1] as const;

/**
 * Portada a pantalla completa. Referencias (motionsites.ai, Travel): «Wild Pil» (una foto dentro de una
 * cápsula en medio del titular) y «Way Farer» (tarjeta flotante para planificar sobre la escena).
 * Siempre con la guía de Figma de Nammu: Lato, verde #00AC8D, azul noche, menta y botones de 6 px.
 * La palabra final rota (lo que más le gustó a Nammu) y la foto de la cápsula cambia con ella.
 * Con movimiento reducido o pausa, todo queda quieto y legible.
 */
export function Hero({ t, lang }: { t: Dictionary["landing"]; lang: string }) {
  const { reduce, calm } = useCalm();
  const words = useMemo(() => [...t.titleWords], [t.titleWords]);
  const [hood, setHood] = useState(0);
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const capsuleScale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [1, 1.35]);
  const cardY = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, -90]);
  const artY = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, 60]);

  // Las ondas llegan cuando la página ya está lista: no compiten con el titular.
  const [wavesReady, setWavesReady] = useState(false);
  useEffect(() => {
    const start = () => setWavesReady(true);
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1));
    const id = window.setTimeout(() => idle(start), 2500);
    return () => window.clearTimeout(id);
  }, []);

  const word = useWordIndex();
  const shownWord = calm ? 0 : word;

  return (
    <section ref={ref} aria-labelledby="portada" className="relative isolate overflow-hidden bg-gradient-to-b from-white via-white to-menta">
      {!calm && wavesReady && (
        <Waves
          className="absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_60%_80%_at_80%_50%,#000_30%,transparent_85%)]"
          lineColor="rgba(0,172,141,0.14)"
          accentColor="rgba(0,172,141,0.45)"
          backgroundColor="transparent"
          lightMode
          spacing={26}
          amplitude={30}
          speed={0.35}
          mouseRadius={180}
          fade={0.25}
        />
      )}

      <div className="mx-auto grid min-h-[calc(100svh-72px)] w-full max-w-7xl items-center gap-10 px-5 pt-8 pb-14 sm:px-8 lg:grid-cols-[1.25fr_0.75fr] lg:gap-12 lg:pt-10">
        <div>
          <motion.span
            className="pill"
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-marca opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex size-2.5 rounded-full bg-marca" />
            </span>
            {t.pill}
          </motion.span>

          <h1 id="portada" className="mt-6 text-[clamp(2.75rem,7.4vw,6.5rem)] leading-[0.95] font-black tracking-[-0.035em] text-noche">
            <span className="sr-only">{t.titleFull}</span>
            <span aria-hidden="true" className="block text-marca-texto">
              {reduce ? t.titleStart : <BlurText text={t.titleStart} animateBy="words" delay={90} trigger="load" className="text-marca-texto" />}
            </span>
            <span aria-hidden="true" className="mt-2 flex flex-wrap items-center gap-x-[0.22em] gap-y-2">
              {reduce ? <span>{t.titleEnd}</span> : <BlurText text={t.titleEnd} animateBy="words" delay={90} trigger="load" />}
              {/* Cápsula con la foto del sitio: cambia a la vez que la palabra y crece al bajar. */}
              <motion.span
                className="relative inline-block h-[0.82em] w-[1.9em] overflow-hidden rounded-full bg-menta align-middle shadow-[0_14px_30px_-12px_rgb(41_50_65/0.55)] ring-4 ring-white"
                style={{ scale: capsuleScale }}
                initial={reduce ? false : { width: "0.82em", opacity: 0 }}
                animate={{ width: "1.9em", opacity: 1 }}
                transition={{ delay: 0.45, duration: 0.8, ease: EASE }}
              >
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.span
                    key={shownWord}
                    className="absolute inset-0"
                    initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.25 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.7, ease: EASE }}
                  >
                    <Image
                      src={t.heroImages[shownWord]}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 220px, 140px"
                      className="object-cover"
                      priority={shownWord === 0}
                    />
                  </motion.span>
                </AnimatePresence>
              </motion.span>
            </span>
            <span aria-hidden="true" className="mt-3 flex">
              {calm ? (
                <span className="inline-block rounded-xl bg-marca-boton px-[0.22em] pb-[0.08em] text-white">{t.titleWords[0]}</span>
              ) : (
<RotatingWord words={words} />
              )}
            </span>
          </h1>

          <p className="mt-7 max-w-[50ch] text-[18px] leading-relaxed text-gris sm:text-[19px]">{t.lead}</p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Magnet padding={60} magnetStrength={4} disabled={calm}>
              <Link href="/mapa" className="btn-primary min-h-14 px-8 text-[17px]">
                {t.ctaPrimary}
              </Link>
            </Magnet>
            <Link href={`/${lang}/login`} className="btn-outline min-h-14 px-7 text-[17px]">
              {t.ctaSecondary}
            </Link>
          </div>
        </div>

        {/* Tarjeta para empezar (como el buscador flotante de Way Farer) sobre el explorador. */}
        <div className="relative mx-auto w-full max-w-[440px] lg:mr-0">
          <motion.div aria-hidden="true" className="relative z-0 -mb-28 ml-auto hidden w-[72%] lg:block" style={{ y: artY }}>
            <Image src="/img/hero-ilustracion.webp" alt="" width={640} height={640} sizes="320px" className="h-auto w-full" />
          </motion.div>

          <motion.div
            className="relative rounded-2xl bg-white/95 p-6 shadow-[0_30px_70px_-24px_rgb(41_50_65/0.45)] ring-1 ring-gris-claro backdrop-blur"
            style={{ y: cardY }}
            initial={reduce ? false : { opacity: 0, y: 40, rotate: 2 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ delay: 0.35, type: "spring", stiffness: 140, damping: 18 }}
          >
            <h2 className="text-[22px] font-black text-noche">{t.plannerTitle}</h2>
            <p className="mt-1 text-[15px] leading-snug text-gris">{t.plannerLead}</p>

            <ul className="mt-4 grid grid-cols-2 gap-2.5">
              {t.plannerHoods.map((h, i) => {
                const on = hood === i;
                return (
                  <li key={h.name}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => setHood(i)}
                      className={`flex min-h-16 w-full flex-col items-start justify-center rounded-md px-3 py-2 text-left transition-colors duration-150 ${on ? "bg-noche text-white" : "bg-menta text-noche ring-marca hover:ring-2"}`}
                    >
                      <span className="text-[15px] leading-tight font-bold">{h.name}</span>
                      <span className={`text-[13px] ${on ? "text-white/80" : "text-gris"}`}>
                        {h.places} {t.plannerPlaces}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 flex gap-3 rounded-md border border-gris-claro p-3">
              <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-aviso/25 text-noche">
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                </svg>
              </span>
              <p className="text-[14px] leading-snug text-noche">
                <strong className="block">{t.plannerNow}</strong>
                {t.plannerNowText}
              </p>
            </div>

            <Link href="/mapa" className="btn-primary mt-4 min-h-13 w-full text-[16px]">
              {t.plannerCta}
            </Link>

            {/* El sello cae sobre la tarjeta: el momento de juego de la portada. */}
            <motion.div
              aria-hidden="true"
              className="absolute -top-7 -left-7 flex items-center gap-2.5 rounded-2xl bg-white px-3.5 py-2.5 shadow-[0_18px_40px_-16px_rgb(41_50_65/0.5)] ring-1 ring-gris-claro"
              initial={reduce ? false : { opacity: 0, scale: 1.8, rotate: -24 }}
              animate={{ opacity: 1, scale: 1, rotate: -7 }}
              transition={{ delay: 1.2, type: "spring", stiffness: 520, damping: 20 }}
            >
              <span className="grid size-9 place-items-center rounded-full bg-marca text-white">
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
              <span className="leading-tight">
                <span className="block text-[14px] font-black text-noche">{t.heroStamp}</span>
                <span className="block text-[12px] text-gris">{t.heroStampPlace}</span>
              </span>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/** Aislada para que el cambio de foto de la cápsula no vuelva a pintar la palabra a mitad de animación. */
const RotatingWord = memo(function RotatingWord({ words }: { words: string[] }) {
  useEffect(() => () => setWordIndex(0), []);
  return (
    <RotatingText
      onNext={setWordIndex}
      texts={words}
      rotationInterval={2600}
      staggerDuration={0.02}
      splitBy="characters"
      mainClassName="overflow-hidden rounded-xl bg-marca-boton px-[0.22em] pb-[0.08em] text-white"
      elementLevelClassName="inline-block"
    />
  );
});

// Índice de la palabra que rota, compartido con la foto de la cápsula sin volver a pintar la palabra.
let wordIndex = 0;
const wordListeners = new Set<() => void>();
function setWordIndex(i: number) {
  wordIndex = i;
  wordListeners.forEach((l) => l());
}
function useWordIndex() {
  return useSyncExternalStore(
    (cb) => {
      wordListeners.add(cb);
      return () => wordListeners.delete(cb);
    },
    () => wordIndex,
    () => 0,
  );
}
