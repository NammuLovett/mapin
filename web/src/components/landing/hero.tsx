"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import Waves from "@/components/bits/Waves";
import BlurText from "@/components/bits/BlurText";
import RotatingText from "@/components/bits/RotatingText";
import CountUp from "@/components/bits/CountUp";
import Magnet from "@/components/bits/Magnet";
import type { Dictionary } from "@/i18n";

/**
 * Portada sobre la landing de Figma: titular verde, ilustración del explorador a la derecha.
 * Mejoras con React Bits: curvas de nivel vivas de fondo (Waves, responde al cursor), titular que
 * entra desenfocado (BlurText), la palabra final rota (RotatingText), cifras que cuentan (CountUp)
 * y botón magnético. Con movimiento reducido todo queda quieto y legible.
 */
export function Hero({ t, lang }: { t: Dictionary["landing"]; lang: string }) {
  const reduce = useReducedMotion();
  return (
    <section className="relative isolate overflow-hidden bg-gradient-to-b from-white via-white to-menta">
      <Waves
        className="absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_70%_80%_at_75%_45%,#000_30%,transparent_85%)]"
        lineColor="rgba(0,172,141,0.16)"
        accentColor="rgba(0,172,141,0.5)"
        backgroundColor="transparent"
        lightMode
        spacing={26}
        amplitude={30}
        speed={0.35}
        mouseRadius={180}
        fade={0.25}
      />
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 pt-10 pb-16 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pt-16 lg:pb-24">
        <div>
          <motion.span
            className="pill"
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
          >
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-marca opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex size-2.5 rounded-full bg-marca" />
            </span>
            {t.pill}
          </motion.span>

          <h1 className="mt-5 text-[44px] leading-[1.02] font-black tracking-[-0.03em] text-noche sm:text-[64px]">
            <span className="sr-only">{t.titleFull}</span>
            <span aria-hidden="true" className="block">
              <BlurText text={t.titleStart} animateBy="words" delay={90} trigger="load" className="text-marca-texto" />
            </span>
            <span aria-hidden="true" className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
              <BlurText text={t.titleEnd} animateBy="words" delay={90} trigger="load" />
              <RotatingText
                texts={[...t.titleWords]}
                rotationInterval={2400}
                staggerDuration={0.02}
                splitBy="characters"
                mainClassName="overflow-hidden rounded-xl bg-marca px-3 pb-1 text-white sm:px-4"
                elementLevelClassName="inline-block"
              />
            </span>
          </h1>

          <p className="mt-6 max-w-[52ch] text-[18px] leading-relaxed text-gris">{t.lead}</p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Magnet padding={60} magnetStrength={4}>
              <Link href="/mapa" className="btn-primary min-h-14 px-8 text-[17px]">
                {t.ctaPrimary}
              </Link>
            </Magnet>
            <Link href={`/${lang}/login`} className="btn-outline min-h-14 px-7 text-[17px]">
              {t.ctaSecondary}
            </Link>
          </div>

          <dl className="mt-10 grid max-w-md grid-cols-3 gap-4">
            {t.stats.map((s) => (
              <div key={s.label} className="flex flex-col">
                <dt className="text-[14px] text-gris">{s.label}</dt>
                <dd className="order-first text-[34px] leading-none font-black text-noche tabular-nums">
                  <CountUp to={s.value} from={s.value === 0 ? 30 : 0} direction="up" duration={1.6} suffix={"suffix" in s ? s.suffix : ""} />
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative mx-auto w-full max-w-[560px]">
          <div aria-hidden="true" className="absolute inset-[8%] -z-10 rounded-full bg-marca/15 blur-3xl" />
          <motion.div
            animate={reduce ? undefined : { y: [0, -12, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          >
            <Image
              src="/img/hero-ilustracion.webp"
              alt=""
              width={640}
              height={640}
              priority
              sizes="(min-width: 1024px) 560px, 90vw"
              className="h-auto w-full"
            />
          </motion.div>

          <motion.div
            aria-hidden="true"
            className="absolute top-[58%] left-0 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-[0_18px_40px_-16px_rgb(41_50_65/0.45)] sm:-left-4"
            initial={reduce ? false : { opacity: 0, scale: 0.6, rotate: -14 }}
            animate={{ opacity: 1, scale: 1, rotate: -6 }}
            transition={{ delay: 1.1, type: "spring", stiffness: 420, damping: 18 }}
          >
            <span className="grid size-10 place-items-center rounded-full bg-marca text-white">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
            <span className="leading-tight">
              <span className="block text-[15px] font-black text-noche">{t.heroStamp}</span>
              <span className="block text-[13px] text-gris">{t.heroStampPlace}</span>
            </span>
          </motion.div>

          <motion.div
            aria-hidden="true"
            className="absolute right-0 bottom-[10%] w-48 rounded-2xl bg-noche px-4 py-3 text-white shadow-[0_18px_40px_-16px_rgb(41_50_65/0.6)] sm:-right-2"
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.4, duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
          >
            <span className="text-[13px] font-bold">{t.heroProgress}</span>
            <span className="mt-2 block h-2 overflow-hidden rounded-full bg-white/15">
              <motion.span
                className="block h-full rounded-full bg-marca"
                initial={reduce ? false : { width: "60%" }}
                animate={{ width: "80%" }}
                transition={{ delay: 2, duration: 0.9, ease: [0.23, 1, 0.32, 1] }}
              />
            </span>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
