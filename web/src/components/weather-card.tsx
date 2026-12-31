"use client";

import type { Place } from "@/lib/types";
import type { WeatherNow } from "@/lib/weather";
import { stormWarning, canRecommendBeach, hasStormInputs } from "@/lib/now";
import type { SeaLevel, SeaNow } from "@/lib/sea";
import type { CoastNow } from "@/lib/coast";
import { usable, type Feed } from "@/lib/aemet-data";
import { feedNote } from "./now-feeds";
import { screenText } from "@/i18n/screen";
import { useAppLang, useAppText } from "@/i18n/app";

const SEA_DOT: Record<SeaLevel, string> = { debil: "bg-exito", moderado: "bg-aviso", fuerte: "bg-error" };

/**
 * «Ahora mismo en Ceuta»: tiempo de hoy, estado del mar y la playa que mejor va con el viento.
 * Usa la misma lógica y los mismos textos del mar que la pantalla de tele (/pantalla).
 */
export function WeatherCard({
  weather,
  sea,
  coast,
  places,
  city,
}: {
  weather: Feed<WeatherNow>;
  sea: Feed<SeaNow>;
  /** Predicción costera de AEMET (estado de la mar y mar de fondo en el Estrecho). */
  coast: Feed<CoastNow>;
  places: Place[];
  city: string;
}) {
  const t = useAppText();
  const [lang] = useAppLang();
  const w = weather.data;
  const s = sea.data;
  const c = coast.data;
  const st = screenText[lang];
  const freshWeather = usable(weather);
  const storm = stormWarning(freshWeather, usable(sea), usable(coast));
  const fmtR = (r: { min: number; max: number } | null | undefined) => (r ? (r.min === r.max ? `${r.min}` : `${r.min}–${r.max}`) : null);
  const swell = fmtR(c?.swell);
  const swellWest = swell ? null : fmtR(c?.swellWest);
  const rainy = (w?.rainProbability ?? -1) >= 50;
  const beach = canRecommendBeach(freshWeather, usable(sea), usable(coast)) ? places.find((p) => p.bestWithWind === freshWeather?.wind && p.status === "published") : null;

  return (
    <section aria-labelledby="tiempo" className="rounded-xl bg-menta p-4 text-noche">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="tiempo" className="text-[14px] font-bold text-marca-texto">
            {t.weather.title} {city}
          </h2>
          <p className="text-[12px] text-gris">{feedNote(st, lang, weather)}</p>
          {w ? <p className="mt-0.5 flex items-baseline gap-2">
            <span className="text-[32px] leading-none font-black tabular-nums">{w.maxTemp !== null ? `${w.maxTemp}°` : "–"}</span>
            {lang === "es" && w.sky && <span className="text-[15px] font-semibold">{w.sky}</span>}
          </p> : <p className="mt-1 text-[14px]">{st.noWeather}</p>}
        </div>
        {w && w.rainProbability !== null && <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-white">
          {rainy ? (
            <svg viewBox="0 0 24 24" className="size-7 text-info" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M7 15a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1.5A3.5 3.5 0 0 1 17 15Z" />
              <path d="M9 18l-1 2M13 18l-1 2M17 18l-1 2" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="size-7 text-aviso" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <circle cx="12" cy="12" r="4" fill="currentColor" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
          )}
        </span>}
      </div>
      {w && <dl className="mt-3 grid grid-cols-2 gap-2 text-[14px]">
        <div className="rounded-md bg-white px-3 py-2">
          <dt className="text-gris">{t.weather.wind}</dt>
          <dd className="font-bold capitalize">
            {w.wind ? st.windName[w.wind] : w.windSpeed === 0 ? st.calmWind : "–"}
            {w.windSpeed !== null ? <span className="font-semibold text-gris normal-case"> · {w.windSpeed} km/h</span> : null}
          </dd>
        </div>
        <div className="rounded-md bg-white px-3 py-2">
          <dt className="text-gris">{t.weather.rain}</dt>
          <dd className="font-bold tabular-nums">{w.rainProbability !== null ? `${w.rainProbability} %` : "–"}</dd>
        </div>
      </dl>}
      <p className="mt-2 text-[12px] text-gris">{st.sea} · {feedNote(st, lang, sea)}</p>
      {s ? (
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-white px-3 py-2 text-[14px]">
          {([
            [st.morning, s.wavesAm],
            [st.afternoon, s.wavesPm],
          ] as const).map(([label, l]) =>
            l ? (
              <span key={label} className="flex items-center gap-1.5 font-bold">
                <span aria-hidden="true" className={`size-2.5 rounded-full ${SEA_DOT[l]}`} />
                {label}: {st.seaLevel[l]}
              </span>
            ) : null,
          )}
          {s.uvMax !== null && <span className="font-bold">{st.uv} {s.uvMax}</span>}
          {s.waterTemp !== null && (
            <span className="font-bold">
              {st.water} {s.waterTemp}°
            </span>
          )}
        </p>
      ) : <p className="text-[14px]">{st.noSea}</p>}
      <p className="mt-2 text-[12px] text-gris">{st.strait} · {feedNote(st, lang, coast)}</p>
      {c && (c.seaState || swell || swellWest) ? (
        <p className="mt-2 rounded-md bg-white px-3 py-2 text-[14px]">
          <strong>{[c.seaState ? st.douglas[c.seaState] : null, swell ? st.swell(swell) : null, swellWest ? st.swellWest(swellWest) : null].filter(Boolean).join(" · ")}</strong>
        </p>
      ) : <p className="text-[14px]">{st.noCoast}</p>}
      {storm && <p className="mt-2 rounded-md bg-aviso/25 px-3 py-2 text-[14px] leading-snug font-bold">{st.storm}</p>}
      {!storm && !hasStormInputs(freshWeather, usable(sea), usable(coast)) && <p className="mt-2 text-[14px]">{st.boatsUncertain}</p>}
      {beach && !storm && (
        <p className="mt-3 text-[14px] leading-snug">
          {t.weather.beach(freshWeather!.wind!)} <strong>{beach.name}</strong>
        </p>
      )}
      <p className="mt-2 text-[12px] text-gris">{st.source}</p>
    </section>
  );
}
