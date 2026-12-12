"use client";

import Link from "next/link";
import TiltedCard from "@/components/bits/TiltedCard";
import BlurText from "@/components/bits/BlurText";
import ScrollVelocity from "@/components/bits/ScrollVelocity";
import type { Dictionary } from "@/i18n";
import { useRef } from "react";
import { useInView } from "motion/react";
import { useCalm } from "./calm";
import { HandNote, HandUnderline } from "./hand";

/**
 * "Sitios populares" de la landing de Figma: banda azul noche con fotos verticales y la etiqueta
 * blanca encima. Mejora: tarjetas que se inclinan en 3D con reflejo (TiltedCard) y una cinta de
 * nombres que acelera con el scroll (ScrollVelocity). Sin estrellas: Mapin no puntúa sitios.
 */
export function Popular({ t }: { t: Dictionary["landing"] }) {
  const { reduce, calm } = useCalm();
  const band = useRef<HTMLDivElement>(null);
  const bandInView = useInView(band, { margin: "200px" });
  return (
    <section aria-labelledby="populares" className="relative overflow-hidden bg-noche pt-6 pb-28 text-white">
      <div ref={band} aria-hidden="true" className="border-y border-white/10 py-4 text-white/90">
        {calm || !bandInView ? (
          <p className="overflow-hidden px-5 text-[28px] font-black tracking-tight whitespace-nowrap sm:text-[40px]">
            {t.marquee.join("  •  ")}
          </p>
        ) : (
          <ScrollVelocity
            texts={[t.marquee.join("  •  ") + "  •  "]}
            velocity={40}
            className="px-2 text-[28px] font-black tracking-tight sm:text-[40px]"
            fadeEdges
          />
        )}
      </div>
      <div className="mx-auto w-full max-w-6xl px-5 pt-16 sm:px-8">
        <h2 id="populares" className="text-center text-[34px] font-black tracking-tight sm:text-[44px]">
          {reduce ? t.popularTitle : <BlurText text={t.popularTitle} animateBy="letters" delay={30} className="justify-center" />}
        </h2>
        <HandUnderline className="mx-auto -mt-1 h-4 w-56 text-marca sm:w-72" />
        <p className="mx-auto mt-3 max-w-[44ch] text-center text-[17px] text-white/75">{t.popularLead}</p>

        <ul className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {t.popular.map((p, i) => (
            <li key={p.name} className="relative">
              {/* Nota a mano pegada a la foto, como en los mapas USE-IT. */}
              <HandNote className={`pointer-events-none absolute -top-5 z-10 rounded-sm bg-aviso px-3 py-1.5 text-[22px] text-noche shadow-[0_8px_18px_-8px_rgb(0_0_0/0.6)] ${i % 2 ? "right-3 rotate-3" : "left-3 -rotate-3"}`}>
                {p.note}
              </HandNote>
              <Link href={p.href} className="block rounded-[18px]">
                <TiltedCard
                  imageSrc={p.image}
                  altText={p.name}
                  containerHeight="380px"
                  imageHeight="380px"
                  imageWidth="100%"
                  radius={18}
                  rotateAmplitude={14}
                  scaleOnHover={1.06}
                  showTooltip={false}
                  flipOnClick={false}
                  glare={0.45}
                  shadow={0.7}
                  intro
                  introDelay={i * 0.12}
                  displayOverlayContent
                  overlayDepth={45}
                  overlayContent={
                    <div className="absolute inset-x-3 bottom-3 rounded-xl bg-white p-4 text-noche shadow-lg">
                      <p className="text-[17px] leading-tight font-black">{p.name}</p>
                      <p className="mt-1 text-[14px] text-gris">{p.hood}</p>
                      <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-menta px-2.5 py-0.5 text-[12px] font-bold text-marca-texto">
                        <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden="true">
                          <path d="M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM10 10h1.5v1.5H10zM12.5 12.5H14V14h-1.5zM12.5 9H14v1.5h-1.5zM9 12.5h1.5V14H9z" />
                        </svg>
                        {t.popularStamp}
                      </p>
                    </div>
                  }
                />
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-12 text-center">
          <Link href="/mapa" className="btn min-h-12 bg-white px-7 text-noche hover:bg-menta">
            {t.popularCta}
          </Link>
        </div>
      </div>
      <svg aria-hidden="true" viewBox="0 0 1440 120" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-20 w-full text-white sm:h-28">
        <path fill="currentColor" d="M0 70C180 52 360 38 560 62s380 40 560 18 240-30 320-34V120H0Z">
          <animate
            attributeName="d"
            dur="9s"
            repeatCount="indefinite"
            values="M0 70C180 52 360 38 560 62s380 40 560 18 240-30 320-34V120H0Z;M0 60C200 78 380 74 580 50s360-28 540-6 240 34 320 30V120H0Z;M0 70C180 52 360 38 560 62s380 40 560 18 240-30 320-34V120H0Z"
          />
        </path>
      </svg>
    </section>
  );
}
