"use client";

import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { preload } from "react-dom";
import { memo, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useScroll, useTransform, type Target } from "motion/react";
import RotatingText from "@/components/bits/RotatingText";
import Magnet from "@/components/bits/Magnet";
import type { Dictionary } from "@/i18n";
import { useCalm } from "./calm";
import { HandArrow, HandNote } from "./hand";
import { Stamp } from "@/components/stamp";


const EASE = [0.23, 1, 0.32, 1] as const;

/**
 * Portada a pantalla completa con una foto real de Ceuta (Commons, CC BY-SA, crédito visible) y un
 * movimiento de cámara lento. Referencias (motionsites.ai, Travel): «Mostar Guide» y «yondering» (foto
 * del destino a sangre con el titular encima), «Wild Pil» (foto en una cápsula dentro del titular) y
 * «Way Farer» (barra flotante para elegir por dónde empezar).
 * Siempre con la guía de Figma de Nammu: Lato, verde #00AC8D, azul noche, menta y botones de 6 px.
 * La palabra final rota (lo que más le gustó a Nammu) y la foto de la cápsula cambia con ella.
 * Con movimiento reducido o pausa, todo queda quieto y legible.
 */
const { props: mobilePhoto } = getImageProps({
  src: "/img/ceuta-panoramica-movil.webp",
  alt: "",
  width: 1400,
  height: 1185,
  quality: 50,
  sizes: "(min-width: 640px) 130vw, 100vw",
});
const {
  props: { srcSet: desktopSrcSet },
} = getImageProps({ src: "/img/ceuta-panoramica.webp", alt: "", width: 2880, height: 1079, quality: 65, sizes: "160vw" });
const desktopPhoto = { srcSet: desktopSrcSet ?? "", sizes: "160vw" };

export function Hero({ t, lang }: { t: Dictionary["landing"]; lang: string }) {
  // La foto es lo primero que se ve (LCP): se pide en el <head>, una u otra según el ancho.
  preload(mobilePhoto.src, { as: "image", imageSrcSet: mobilePhoto.srcSet ?? "", imageSizes: mobilePhoto.sizes, fetchPriority: "high", media: "(max-width: 1023.98px)" });
  preload(desktopPhoto.srcSet.split(" ")[0], { as: "image", imageSrcSet: desktopPhoto.srcSet, imageSizes: desktopPhoto.sizes, fetchPriority: "high", media: "(min-width: 1024px)" });
  const { reduce, calm } = useCalm();
  const words = useMemo(() => [...t.titleWords], [t.titleWords]);
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const capsuleScale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [1, 1.35]);
  const textY = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, -80]);
  const photoY = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, 160]);
  // Al bajar, la cámara se acerca a la ciudad.
  const photoScale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [1, 1.22]);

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
    <section ref={ref} aria-labelledby="portada" className="relative isolate overflow-hidden bg-noche">
      {/* Primera pantalla: Ceuta de verdad, a pantalla completa, con un movimiento de cámara lento. */}
      <div className="relative flex min-h-[calc(100svh-64px)] flex-col justify-end lg:min-h-[calc(100svh-72px)]">
        <motion.div aria-hidden="true" className="absolute inset-0 -z-10" style={{ y: photoY, scale: photoScale }}>
          {/* Móvil: recorte centrado en el Monte Hacho, arriba; escritorio: la panorámica entera. */}
          <div className={`absolute inset-x-0 top-0 h-[64%] lg:inset-0 lg:h-full ${calm ? "" : "camara-lenta"}`}>
            <picture>
              <source media="(min-width: 1024px)" srcSet={desktopPhoto.srcSet} sizes={desktopPhoto.sizes} />
              <img {...mobilePhoto} alt="" loading="eager" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover object-[50%_60%] contrast-[1.12] saturate-[1.2] lg:object-[50%_50%]" />
            </picture>
          </div>
          {/* Velo para leer el texto: oscuro abajo y a la izquierda, la foto limpia arriba a la derecha. */}
          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(41_50_65/0.92)_0%,rgb(41_50_65/0.55)_38%,rgb(41_50_65/0)_68%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(41_50_65/0.45)_0%,rgb(41_50_65/0)_55%)]" />
        </motion.div>

        {/* El momento de juego: un sello de Mapin cae sobre el cielo de Ceuta. */}
        <div aria-hidden="true" className="pointer-events-none absolute top-9 right-4 w-[100px] text-white drop-shadow-[0_4px_14px_rgb(14_20_30/0.35)] sm:w-[150px] lg:top-[9%] lg:right-[9%] lg:w-[210px]">
          <div className="entra-sello" style={{ "--d": "0.9s" } as React.CSSProperties}>
            <Stamp ring="MAPIN ★ CEUTA" center={t.heroStamp} seed="portada" style={{ "--stamp-color": "#00ac8d", "--stamp-blend": "normal" } as React.CSSProperties} />
          </div>
        </div>

        <motion.div className="mx-auto w-full max-w-7xl px-5 pt-24 pb-8 sm:px-8 lg:pb-10" style={{ y: textY }}>
          <span className="inline-flex min-h-8 items-center gap-2 rounded-full bg-white/15 px-3 text-[14px] font-bold text-white ring-1 ring-white/30 backdrop-blur-sm">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-marca opacity-70 motion-reduce:hidden" />
              <span className="relative inline-flex size-2.5 rounded-full bg-marca" />
            </span>
            {t.pill}
          </span>

          <h1 id="portada" className="mt-5 text-[clamp(2.75rem,6.2vw,5.75rem)] leading-[0.92] font-black tracking-[-0.035em] text-white [text-shadow:0_2px_18px_rgb(14_20_30/0.55)]">
            <span className="sr-only">{t.titleFull}</span>
            <span aria-hidden="true" className="block">{t.titleStart}</span>
            <span aria-hidden="true" className="mt-1 flex flex-wrap items-center gap-x-[0.22em] gap-y-2">
              <span>{t.titleEnd}</span>
              {/* Postal del sitio: foto + nombre, cambia a la vez que la palabra y se inclina como una foto pegada. */}
              <motion.span
                className="relative inline-flex -rotate-[4deg] flex-col rounded-[6px] bg-white p-[5px] pb-0 align-middle shadow-[0_16px_34px_-12px_rgb(0_0_0/0.65)] lg:p-2 lg:pb-0"
                style={{ scale: capsuleScale }}
              >
                <span className="relative block h-[1.05em] w-[1.5em] overflow-hidden rounded-[3px] bg-menta">
                  <AnimatePresence initial={false} mode="popLayout">
                    <motion.span
                      key={shownWord}
                      className="absolute inset-0"
                      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.2 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.6, ease: EASE }}
                    >
                      <Image src={t.heroImages[shownWord]} alt="" fill sizes="(min-width: 1024px) 200px, 110px" className="object-cover" />
                    </motion.span>
                  </AnimatePresence>
                </span>
                <span className="flex h-6 items-center gap-1 text-[11px] leading-none font-black tracking-normal text-noche [text-shadow:none] lg:h-8 lg:text-[14px]">
                  <svg viewBox="0 0 24 24" className="size-3 shrink-0 fill-marca lg:size-3.5" aria-hidden="true">
                    <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
                  </svg>
                  <span className="truncate">{t.heroImagesAlt[shownWord]}</span>
                </span>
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

          <div className="mt-6 flex flex-col gap-6 lg:mt-8 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
            <div>
              <p className="max-w-[44ch] text-[17px] leading-relaxed text-white/90 lg:text-[19px]">{t.lead}</p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Magnet padding={60} magnetStrength={4} disabled={calm}>
                  <Link href="/mapa" className="btn-primary min-h-13 px-6 text-[16px] lg:min-h-14 lg:px-8 lg:text-[17px]">
                    {t.ctaPrimary}
                  </Link>
                </Magnet>
                <Link
                  href={`/${lang}/login`}
                  className="btn min-h-13 border-2 border-white/80 px-5 text-[16px] text-white hover:bg-white hover:text-noche lg:min-h-14 lg:px-7 lg:text-[17px]"
                >
                  {t.ctaSecondary}
                </Link>
              </div>
            </div>
            {/* Barra para elegir barrio (como el buscador flotante de Way Farer), con una nota a mano. */}
            <div className="relative hidden shrink-0 lg:block">
              <div className="pointer-events-none absolute -top-[74px] left-4 flex items-end gap-1 text-aviso [text-shadow:0_2px_10px_rgb(14_20_30/0.6)]">
                <HandNote className="-rotate-6 text-[32px]">{t.heroNote}</HandNote>
                <HandArrow className="h-14 w-16 translate-y-5 drop-shadow-[0_2px_6px_rgb(14_20_30/0.5)]" delay="1s" />
              </div>
              <div className="entra-sube rounded-2xl bg-white/95 p-3 pl-5 shadow-[0_30px_70px_-24px_rgb(0_0_0/0.6)] backdrop-blur" style={{ "--d": "0.3s" } as React.CSSProperties}>
                {hoods}
              </div>
            </div>
          </div>

          <p className="mt-6 pr-52 text-[12px] text-white/75 lg:pr-0">
            {t.heroCredit}{" "}
            <a className="underline hover:text-white" href="https://commons.wikimedia.org/wiki/File:Pan%C3%B3ramica_de_Ceuta_desde_el_mirador_de_Isabel_II.jpg">
              Mario Sánchez Bueno
            </a>{" "}
            · <a className="underline hover:text-white" href="https://creativecommons.org/licenses/by-sa/2.0/deed.es">CC BY-SA 2.0</a>
          </p>
        </motion.div>
      </div>

      {/* Móvil: los barrios debajo de la foto. */}
      <div className="bg-white px-5 pt-5 pb-10 sm:px-8 lg:hidden">
        <HandNote className="mb-2 -rotate-3 text-marca-texto">{t.heroNote}</HandNote>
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
      // Salida rápida: la caja verde casi no se queda vacía entre palabra y palabra.
      exit={{ y: "-120%", opacity: 0, transition: { duration: 0.16, ease: "easeIn" } } as Target}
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
