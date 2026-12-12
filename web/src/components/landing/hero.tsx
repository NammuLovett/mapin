"use client";

import Image from "next/image";
import Link from "next/link";
import { memo, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import RotatingText from "@/components/bits/RotatingText";
import Magnet from "@/components/bits/Magnet";
import type { Dictionary } from "@/i18n";
import { useCalm } from "./calm";
import { CeutaScene } from "./ceuta-scene";


const EASE = [0.23, 1, 0.32, 1] as const;

/**
 * Portada a pantalla completa sobre la escena dibujada de Ceuta. Referencias (motionsites.ai, Travel):
 * «Wild Pil» (una foto dentro de una cápsula en medio del titular), «Way Farer» (barra flotante para
 * elegir por dónde empezar) y los paisajes a pantalla completa de «Mostar Guide» y «yondering».
 * Siempre con la guía de Figma de Nammu: Lato, verde #00AC8D, azul noche, menta y botones de 6 px.
 * La palabra final rota (lo que más le gustó a Nammu) y la foto de la cápsula cambia con ella.
 * Con movimiento reducido o pausa, todo queda quieto y legible.
 */
export function Hero({ t, lang }: { t: Dictionary["landing"]; lang: string }) {
  const { reduce, calm } = useCalm();
  const words = useMemo(() => [...t.titleWords], [t.titleWords]);
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const capsuleScale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [1, 1.35]);
  const textY = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, -60]);

  const word = useWordIndex();
  const shownWord = calm ? 0 : word;

  const hoods = (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
      <h2 className="text-[17px] font-black text-noche lg:max-w-[9ch] lg:leading-tight">{t.plannerTitle}</h2>
      <ul className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {t.plannerHoods.map((h) => (
          <li key={h.slug}>
            <Link
              href={`/mapa?barrio=${h.slug}`}
              className="flex min-h-14 flex-col justify-center rounded-md bg-menta px-3.5 py-1.5 text-noche ring-marca transition-[box-shadow,background-color] duration-150 hover:bg-white hover:ring-2"
            >
              <span className="text-[15px] leading-tight font-bold">{h.name}</span>
              <span className="text-[13px] text-gris">
                {h.places} {t.plannerPlaces}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <section ref={ref} aria-labelledby="portada" className="relative isolate overflow-hidden">
      {/* Primera pantalla: la escena de Ceuta ocupa todo el fondo; el texto va sobre el cielo y el Estrecho. */}
      <div className="relative flex min-h-[calc(100svh-64px)] flex-col lg:min-h-[calc(100svh-72px)]">
        <CeutaScene target={ref} calm={calm} reduce={reduce} stamp={t.heroStamp} />

        <motion.div className="mx-auto w-full max-w-7xl px-5 pt-6 sm:px-8 lg:pt-12" style={{ y: textY }}>
          <span className="pill">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-marca opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex size-2.5 rounded-full bg-marca" />
            </span>
            {t.pill}
          </span>

          <h1 id="portada" className="mt-5 text-[clamp(2.5rem,5.2vw,4.75rem)] leading-[0.95] font-black tracking-[-0.035em] text-noche lg:mt-6">
            <span className="sr-only">{t.titleFull}</span>
            <span aria-hidden="true" className="block text-marca-texto">
              {t.titleStart}
            </span>
            <span aria-hidden="true" className="mt-2 flex flex-wrap items-center gap-x-[0.22em] gap-y-2">
              <span>{t.titleEnd}</span>
              {/* Cápsula con la foto del sitio: cambia a la vez que la palabra y crece al bajar. */}
              <motion.span
                className="relative inline-block h-[0.82em] w-[1.9em] overflow-hidden rounded-full bg-menta align-middle shadow-[0_14px_30px_-12px_rgb(41_50_65/0.55)] ring-4 ring-white"
                style={{ scale: capsuleScale }}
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

          <p className="mt-6 hidden max-w-[44ch] text-[18px] leading-relaxed text-gris lg:block">{t.lead}</p>

          <div className="mt-6 flex flex-wrap items-center gap-3 lg:mt-8">
            <Magnet padding={60} magnetStrength={4} disabled={calm}>
              <Link href="/mapa" className="btn-primary min-h-13 px-6 text-[16px] lg:min-h-14 lg:px-8 lg:text-[17px]">
                {t.ctaPrimary}
              </Link>
            </Magnet>
            <Link href={`/${lang}/login`} className="btn-outline min-h-13 bg-white px-5 text-[16px] lg:min-h-14 lg:px-7 lg:text-[17px]">
              {t.ctaSecondary}
            </Link>
          </div>
        </motion.div>

        {/* Escritorio: barra para elegir barrio flotando sobre el mar (como el buscador de Way Farer). */}
        <div className="mx-auto mt-auto hidden w-full max-w-7xl px-8 pt-8 pb-8 lg:block">
          <div
            className="entra-sube inline-block rounded-2xl bg-white/95 p-3 pl-5 shadow-[0_30px_70px_-24px_rgb(41_50_65/0.45)] ring-1 ring-gris-claro backdrop-blur"
            style={{ "--d": "0.3s" } as React.CSSProperties}
          >
            {hoods}
          </div>
        </div>
      </div>

      {/* Móvil: el resto debajo de la escena. */}
      <div className="flex flex-col gap-6 px-5 pt-6 pb-10 sm:px-8 lg:hidden">
        <p className="max-w-[48ch] text-[17px] leading-relaxed text-gris">{t.lead}</p>
        {hoods}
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
      staggerDuration={0.015}
      splitBy="characters"
      transition={{ type: "spring", damping: 30, stiffness: 520 }}
      exit={{ y: "-120%", opacity: 0 }}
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
