"use client";

import ScrollStack, { ScrollStackItem } from "@/components/bits/ScrollStack";
import { Stamp } from "@/components/stamp";
import type { Dictionary } from "@/i18n";
import { useCalm } from "./calm";

// ScrollStack pinta el fondo con su propia propiedad: los colores de la guía van por style.
const CARD = [
  { background: "#e1f9f4", color: "#293241" },
  { background: "#00866e", color: "#ffffff" },
  { background: "#293241", color: "#ffffff" },
  { background: "#ebbc2e", color: "#293241" },
];

/**
 * Niveles del juego como tarjetas que se apilan al bajar (ScrollStack de React Bits).
 * Es el momento "de juego" de la portada: cada tarjeta lleva su sello.
 */
export function Levels({ t }: { t: Dictionary["landing"] }) {
  const { reduce } = useCalm();
  return (
    <section aria-labelledby="niveles" className="bg-white pt-8 pb-10">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <h2 id="niveles" className="max-w-[18ch] text-[34px] leading-[1.05] font-black tracking-tight text-noche sm:text-[48px]">
          {t.levelsTitle}
        </h2>
        <p className="mt-4 max-w-[52ch] text-[18px] text-gris">{t.levelsLead}</p>
      </div>
      <div className="mx-auto w-full max-w-4xl px-3 sm:px-8">
        {reduce ? (
          <ol className="mt-8 flex flex-col gap-5">
            {t.levels.map((lv, i) => (
              <li key={lv.name} style={CARD[i]} className="flex items-center justify-between gap-6 rounded-[28px] p-8 sm:p-12">
                <div>
                  <p className="text-[15px] font-bold">
                    {t.levelLabel} {i + 1}
                  </p>
                  <h3 className="mt-2 text-[34px] leading-none font-black tracking-tight sm:text-[52px]">{lv.name}</h3>
                  <p className="mt-4 max-w-[30ch] text-[17px] leading-snug">{lv.text}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : (
        <ScrollStack useWindowScroll itemDistance={80} itemStackDistance={26} stackPosition="18%" baseScale={0.86} blurAmount={0.6}>
          {t.levels.map((lv, i) => (
            <ScrollStackItem key={lv.name} style={CARD[i]} itemClassName={`flex items-center justify-between gap-6 !h-72 sm:!h-80 !p-8 sm:!p-12 !rounded-[28px]`}>
              <div>
                <p className="text-[15px] font-bold">
                  {t.levelLabel} {i + 1}
                </p>
                <h3 className="mt-2 text-[34px] leading-none font-black tracking-tight sm:text-[52px]">{lv.name}</h3>
                <p className="mt-4 max-w-[30ch] text-[17px] leading-snug">{lv.text}</p>
              </div>
              <div className="hidden shrink-0 sm:block">
                <Stamp
                  ring={`MAPIN · CEUTA · ${t.levelLabel.toUpperCase()} ${i + 1}`}
                  center={lv.name}
                  className="size-40"
                  style={{ ["--stamp-color" as string]: "currentColor", ["--stamp-blend" as string]: "normal" }}
                />
              </div>
            </ScrollStackItem>
          ))}
        </ScrollStack>
        )}
      </div>
    </section>
  );
}
