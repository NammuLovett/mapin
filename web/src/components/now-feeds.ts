"use client";

import { useState } from "react";
import { resolveFeed, type AemetStamp, type Feed } from "@/lib/aemet-data";
import { EXAMPLES, type ScreenExample } from "@/lib/now-demo";
import type { WeatherNow } from "@/lib/weather";
import type { SeaNow } from "@/lib/sea";
import type { CoastNow } from "@/lib/coast";
import type { ScreenText } from "@/i18n/screen";

/** Guarda solo las respuestas reales vistas en este montaje, nunca los ejemplos. */
export function useNowFeeds(weather: WeatherNow | null, sea: SeaNow | null, coast: CoastNow | null, now: Date | null, example: ScreenExample | null = null) {
  const [last, setLast] = useState({ weather, sea, coast });
  if (!example && ((weather && weather !== last.weather) || (sea && sea !== last.sea) || (coast && coast !== last.coast))) {
    setLast({ weather: weather ?? last.weather, sea: sea ?? last.sea, coast: coast ?? last.coast });
  }
  const demo = <T,>(data: T): Feed<T> => ({ data, status: "demo" });
  if (example) return { weather: demo(EXAMPLES[example].weather), sea: demo(EXAMPLES[example].sea), coast: demo(EXAMPLES[example].coast) };
  return {
    weather: resolveFeed(weather, last.weather, now),
    sea: resolveFeed(sea, last.sea, now),
    coast: resolveFeed(coast, last.coast, now),
  };
}

export function feedNote(t: ScreenText, lang: "es" | "en", feed: Feed<AemetStamp>): string {
  if (feed.status === "demo") return t.demoLabel;
  if (feed.status === "missing") return t.unavailable;
  const time = Date.parse(feed.data?.fetchedAt ?? "");
  const stamp = Number.isFinite(time) ? new Intl.DateTimeFormat(lang === "es" ? "es-ES" : "en-GB", {
    timeZone: "Europe/Madrid", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(time) : "";
  return feed.status === "stale" ? t.oldData(stamp) : feed.status === "checking" ? t.checking(stamp) : t.retrieved(stamp);
}
