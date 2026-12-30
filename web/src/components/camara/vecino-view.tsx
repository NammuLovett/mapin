"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { demoCampaign, demoShopPlaces, demoShops } from "@/data/camara-demo";
import { useAppLang, useAppText } from "@/i18n/app";
import { useCamaraText } from "@/i18n/camara";
import { ceuta } from "@/data/ceuta";
import { Stamp, StampSlot } from "../stamp";

function MapLoading() {
  const t = useAppText();
  return <div className="grid h-full place-items-center text-[17px] font-bold text-marca-texto">{t.map.loading}</div>;
}

const MapView = dynamic(() => import("../map-view").then((m) => m.MapView), { ssr: false, loading: () => <MapLoading /> });

const KEY = "mapin-demo-camara";

function loadBought(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function fmtDate(iso: string, lang: string) {
  return new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "es-ES", { day: "numeric", month: "long", timeZone: "Europe/Madrid" }).format(
    new Date(iso),
  );
}

/** Tarjeta de la campaña con las casillas como sellos: lo mismo que vería el vecino en su cartilla. */
export function CampaignProgress({ bought }: { bought: string[] }) {
  const t = useCamaraText();
  const [lang] = useAppLang();
  const n = demoCampaign.distinctShops;
  const done = Math.min(bought.length, n);
  const complete = bought.length >= n;
  return (
    <section aria-labelledby="campana" className="rounded-[18px] bg-menta p-5 text-noche">
      <p className="text-[14px] font-bold text-marca-texto">
        {t.campaign.by(demoCampaign.organizer)} · <span className="rounded bg-white px-1.5 py-0.5">{t.example}</span>
      </p>
      <h2 id="campana" className="slab mt-1 text-[28px]">
        {demoCampaign.name}
      </h2>
      <p className="mt-1 text-[17px] leading-snug">{t.campaign.rule(n)}</p>
      <p className="mt-1 text-[14px] text-gris">
        {t.campaign.dates(fmtDate(demoCampaign.startsAt, lang), fmtDate(demoCampaign.endsAt, lang))} · {t.campaign.prize}:{" "}
        {demoCampaign.prize}
      </p>
      <ol className="mt-4 grid grid-cols-5 gap-2" aria-label={t.campaign.progress(done, n)}>
        {Array.from({ length: n }, (_, i) => {
          const slug = bought[i];
          const shop = slug ? demoShops.find((s) => s.slug === slug) : null;
          return (
            <li key={i} className="aspect-square">
              {shop ? (
                <Stamp ring={shop.name} center={t.campaign.stampCenter} seed={shop.slug} className="h-full w-full text-marca" />
              ) : (
                <StampSlot label={t.campaign.slot(i + 1)} className="h-full w-full bg-white/60" />
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-[17px] font-black" aria-live="polite">
        {complete ? t.campaign.done : t.campaign.progress(done, n)}
      </p>
      {complete && <p className="text-[14px]">{t.campaign.doneLead}</p>}
    </section>
  );
}

export function VecinoView() {
  const t = useCamaraText();
  const [bought, setBought] = useState<string[]>([]);
  useEffect(() => {
    const id = setTimeout(() => setBought(loadBought()), 0);
    return () => clearTimeout(id);
  }, []);
  const [selected, setSelected] = useState<string | null>(null);
  const visited = useMemo(() => new Set(bought), [bought]);
  const shop = selected ? demoShops.find((s) => s.slug === selected) : null;

  const save = (next: string[]) => {
    setBought(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* modo privado */
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start">
      <div className="flex flex-col gap-5">
        <CampaignProgress bought={bought} />
        <section aria-labelledby="como" className="rounded-[18px] bg-white p-5 text-noche shadow-[0_8px_24px_-12px_rgb(41_50_65/0.25)]">
          <h2 id="como" className="text-[21px] font-black">
            {t.campaign.howTitle}
          </h2>
          <ol className="mt-2 flex list-decimal flex-col gap-1.5 pl-5 text-[17px] leading-snug">
            {t.campaign.how.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <p className="mt-3 text-[14px] text-gris">{t.campaign.merit}</p>
        </section>
      </div>

      <div className="flex flex-col gap-4">
        <section aria-labelledby="mapa-campana" className="overflow-hidden rounded-[18px] bg-white shadow-[0_8px_24px_-12px_rgb(41_50_65/0.25)]">
          <h2 id="mapa-campana" className="px-5 pt-4 text-[21px] font-black text-noche">
            {t.vecino.mapTitle}
          </h2>
          <div className="relative mt-3 h-[340px] lg:h-[420px]">
            <MapView
              city={{ ...ceuta.city, center: [-5.3113, 35.8878], zoom: 15.4 }}
              places={demoShopPlaces}
              visited={visited}
              selected={selected}
              onSelect={setSelected}
            />
          </div>
          {shop && (
            <div className="flex flex-col gap-3 border-t border-gris-claro p-5 text-noche">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[14px] font-bold text-marca-texto">
                    {t.rubros[shop.rubro]} · <span className="rounded bg-menta px-1.5 py-0.5">{t.example}</span>
                  </p>
                  <h3 className="text-[21px] font-black">{shop.name}</h3>
                  <p className="text-[17px]">{visited.has(shop.slug) ? t.vecino.bought : t.vecino.notYet}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="min-h-11 rounded-md px-3 text-[16px] font-bold text-marca-texto hover:bg-menta"
                >
                  {t.vecino.close}
                </button>
              </div>
              {!visited.has(shop.slug) && (
                <>
                  <button
                    type="button"
                    onClick={() => save([...bought, shop.slug])}
                    className="min-h-12 rounded-md bg-marca-boton px-5 text-[16px] font-bold text-white transition-colors duration-150 hover:bg-marca-hover"
                  >
                    {t.vecino.simulate}
                  </button>
                  <p className="text-[14px] text-gris">{t.vecino.simulateHint}</p>
                </>
              )}
            </div>
          )}
        </section>

        <section aria-labelledby="lista-comercios">
          <div className="flex items-center justify-between gap-3">
            <h2 id="lista-comercios" className="text-[21px] font-black text-noche">
              {t.vecino.listTitle}
            </h2>
            {bought.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  save([]);
                  setSelected(null);
                }}
                className="min-h-11 rounded-md border border-marca-boton bg-white px-4 text-[16px] font-bold text-marca-texto hover:bg-menta"
              >
                {t.vecino.reset}
              </button>
            )}
          </div>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {demoShops.map((s) => (
              <li key={s.slug}>
                <button
                  type="button"
                  onClick={() => setSelected(s.slug)}
                  aria-pressed={selected === s.slug}
                  className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-xl px-4 py-2 text-left transition-colors duration-150 ${selected === s.slug ? "bg-menta ring-2 ring-marca-boton" : "bg-white hover:bg-menta"}`}
                >
                  <span>
                    <span className="block text-[17px] font-bold text-noche">{s.name}</span>
                    <span className="block text-[14px] text-gris">
                      {t.rubros[s.rubro]} · {t.example}
                    </span>
                  </span>
                  {visited.has(s.slug) && (
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-marca text-white" aria-label={t.vecino.bought}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                        <path d="m5 12 5 5 9-10" />
                      </svg>
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
