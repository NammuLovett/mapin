"use client";

import Image from "next/image";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import BlurText from "@/components/bits/BlurText";
import type { Dictionary } from "@/i18n";

/**
 * "Sobre nosotros" de Figma: tres titulares verdes con texto y la ilustración del móvil.
 * Mejora: cada bloque entra al hacer scroll y la ilustración se desplaza en parallax.
 */
export function About({ t }: { t: Dictionary["landing"] }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [60, -60]);
  const rotate = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [-3, 3]);

  return (
    <section ref={ref} aria-labelledby="sobre" className="bg-white py-20 sm:py-28">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <h2 id="sobre" className="text-center text-[34px] font-black tracking-tight text-noche sm:text-[44px]">
          {reduce ? t.aboutTitle : <BlurText text={t.aboutTitle} animateBy="letters" delay={30} className="justify-center" />}
        </h2>
        <div className="mt-14 grid items-center gap-12 lg:grid-cols-[1fr_1fr]">
          <ol className="space-y-10">
            {t.features.map((f, i) => (
              <motion.li
                key={f.title}
                className="flex gap-5"
                initial={reduce ? false : { opacity: 0, x: -24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ delay: i * 0.12, duration: 0.55, ease: [0.23, 1, 0.32, 1] }}
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-menta text-[20px] font-black text-marca-texto">
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-[24px] leading-tight font-black text-marca-texto sm:text-[28px]">{f.title}</h3>
                  <p className="mt-2 max-w-[48ch] text-[17px] leading-relaxed text-gris">{f.text}</p>
                </div>
              </motion.li>
            ))}
          </ol>
          <motion.div style={{ y, rotate }} className="mx-auto w-full max-w-[520px]">
            <Image src="/img/phone-ilustracion.webp" alt="" width={650} height={650} sizes="(min-width: 1024px) 520px, 90vw" className="h-auto w-full" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
