"use client";

import { useState } from "react";
import { useCamaraText } from "@/i18n/camara";
import { PanelView } from "./panel-view";
import { VecinoView } from "./vecino-view";

type Tab = "vecino" | "panel";

/** Demo para la Cámara de Comercio: dos pestañas, lo que ve el vecino y el panel de resultados. */
export function CamaraScreen() {
  const t = useCamaraText();
  const [tab, setTab] = useState<Tab>("vecino");
  const tabs: Tab[] = ["vecino", "panel"];
  return (
    <main className="flex flex-col pb-28 lg:px-10 lg:py-10 lg:pb-10">
      <div className="lg:mx-auto lg:w-full lg:max-w-6xl">
        <header className="bg-menta px-5 pt-6 pb-6 text-noche lg:rounded-2xl lg:px-8 lg:py-8">
          <h1 className="slab text-[36px] leading-tight">{t.title}</h1>
          <p className="mt-2 max-w-3xl text-[17px] leading-snug">{t.lead}</p>
          <p className="mt-3 inline-block rounded-md bg-white px-3 py-2 text-[15px] font-bold">{t.demoBanner}</p>
        </header>
        <div className="px-5 pt-5 lg:px-0">
          <div role="tablist" aria-label={t.tabs.label} className="flex gap-2">
            {tabs.map((k) => (
              <button
                key={k}
                id={`tab-${k}`}
                type="button"
                role="tab"
                aria-selected={tab === k}
                aria-controls={`panel-${k}`}
                onClick={() => setTab(k)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                    const next = tabs[(tabs.indexOf(k) + 1) % tabs.length];
                    setTab(next);
                    document.getElementById(`tab-${next}`)?.focus();
                  }
                }}
                tabIndex={tab === k ? 0 : -1}
                className={`min-h-12 rounded-md px-4 text-[16px] font-bold transition-colors duration-150 ${tab === k ? "bg-noche text-white" : "bg-white text-noche hover:bg-menta"}`}
              >
                {t.tabs[k]}
              </button>
            ))}
          </div>
          <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-5">
            {tab === "vecino" ? <VecinoView /> : <PanelView />}
          </div>
        </div>
      </div>
    </main>
  );
}
