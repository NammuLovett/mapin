import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ceuta } from "@/data/ceuta";
import { NowScreen } from "@/components/now-screen";
import { WeatherCard } from "@/components/weather-card";
import { screenEs, screenEn } from "@/i18n/screen";
import type { SeaNow } from "@/lib/sea";
import type { CoastNow } from "@/lib/coast";

const { appLang } = vi.hoisted(() => ({ appLang: { current: "es" as "es" | "en" } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {} }) }));
vi.mock("@/i18n/app", () => ({
  useAppLang: () => [appLang.current],
  useAppText: () => ({ weather: { title: "Now", wind: "Wind", rain: "Rain", beach: () => "Beach" } }),
}));

const fetchedAt = "2026-12-31T10:00:00Z";
const sea: SeaNow = { beach: "La Ribera", wavesAm: "fuerte", wavesPm: "moderado", waterTemp: 19, uvMax: 3, source: "AEMET", fetchedAt };
const coast: CoastNow = { zone: "Ceuta", text: "", seaState: "fuerte marejada", swell: { min: 2, max: 3 }, source: "AEMET", fetchedAt };
const base = { catalog: ceuta, weather: null, sea: null, coast: null };

describe("renderizado real de componentes (SSR)", () => {
  it.each(["es", "en"] as const)("pantalla sin fuentes: %s muestra ausencias y QR, nunca ejemplo", lang => {
    const t = lang === "es" ? screenEs : screenEn;
    const html = renderToStaticMarkup(createElement(NowScreen, { ...base, mode: lang }));
    expect(html).toContain(t.noWeather);
    expect(html).toContain(t.noSea);
    expect(html).toContain(t.noCoast);
    expect(html).toContain(t.boatsUncertain);
    expect(html).not.toContain(t.sample);
    expect(html).toContain("/img/qr-mapa.svg");
  });
  it.each(["es", "en"] as const)("demo %s está rotulada, conserva QR y muestra aviso de temporal", lang => {
    const t = lang === "es" ? screenEs : screenEn;
    const html = renderToStaticMarkup(createElement(NowScreen, { ...base, mode: lang, example: "temporal" }));
    expect(html.replaceAll("&#x27;", "'")).toContain(t.sample);
    expect(html).toContain(t.demoLabel);
    expect(html).toContain(t.storm);
    expect(html).not.toContain(t.source);
    expect(html).toContain("/img/qr-mapa.svg");
  });
  it("pantalla con caída de tiempo mantiene playa y costa reales", () => {
    const html = renderToStaticMarkup(createElement(NowScreen, { ...base, sea, coast, mode: "es" }));
    expect(html).toContain(screenEs.noWeather);
    expect(html).toContain("19°");
    expect(html).toContain("Fuerte marejada");
    expect(html).not.toContain(screenEs.sample);
  });
  it.each(["es", "en"] as const)("mapa %s no sustituye mar ni costa y avisa con datos vigentes", lang => {
    appLang.current = lang;
    const t = lang === "es" ? screenEs : screenEn;
    const html = renderToStaticMarkup(createElement(WeatherCard, {
      city: "Ceuta", places: ceuta.places,
      weather: { data: null, status: "missing" },
      sea: { data: sea, status: "fresh" },
      coast: { data: coast, status: "fresh" },
    }));
    expect(html).toContain(t.noWeather);
    expect(html).toContain("19°");
    expect(html).toContain(t.douglas["fuerte marejada"]);
    expect(html).toContain(t.storm);
    expect(html).not.toContain(t.sample);
  });
  it("mapa muestra dato obsoleto, no aviso vigente derivado de él", () => {
    appLang.current = "es";
    const html = renderToStaticMarkup(createElement(WeatherCard, {
      city: "Ceuta", places: ceuta.places,
      weather: { data: null, status: "missing" },
      sea: { data: sea, status: "stale" },
      coast: { data: coast, status: "stale" },
    }));
    expect(html).toContain("No vigente");
    expect(html).toContain("19°");
    expect(html).not.toContain(screenEs.storm);
    expect(html).toContain(screenEs.boatsUncertain);
  });
});
