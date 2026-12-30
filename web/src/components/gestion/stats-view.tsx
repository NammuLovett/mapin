"use client";

import { useEffect, useState } from "react";
import { useAppLang } from "@/i18n/app";
import { useGestionText } from "@/i18n/gestion";
import type { GestionApi } from "@/lib/gestion/data";
import { defaultBucket, fullSeries, presetRange, toCsv, type PeriodPreset } from "@/lib/gestion/stats";
import type { Bucket, Cell, GestionCity, GestionPlace, GestionStats } from "@/lib/gestion/types";
import { BarList, ColumnChart, type Bar } from "./charts";
import { Card, Kpi, Note, Spinner, chip, download, input } from "./ui";

const PRESETS: PeriodPreset[] = ["7d", "30d", "90d", "12m", "year", "custom"];

export function StatsView({
  api,
  city,
  places,
  neighborhoods,
  today,
}: {
  api: GestionApi;
  city: GestionCity;
  places: GestionPlace[];
  neighborhoods: Map<string, string>;
  today: string;
}) {
  const t = useGestionText();
  const s = t.stats;
  const [lang] = useAppLang();
  const loc = lang === "en" ? "en-GB" : "es-ES";
  const [preset, setPreset] = useState<PeriodPreset>("30d");
  const [range, setRange] = useState(() => presetRange("30d", today));
  const [custom, setCustom] = useState(range);
  const [bucket, setBucket] = useState<Bucket>(() => defaultBucket(range.from, range.to));
  const [data, setData] = useState<GestionStats | null>(null);
  const [failed, setFailed] = useState(false);
  const [allPlaces, setAllPlaces] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    api.stats(city.slug, range.from, range.to, bucket).then(
      (d) => {
        if (!live) return;
        setData(d);
        setFailed(false);
      },
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [api, city.slug, range, bucket, attempt]);

  function choose(p: PeriodPreset) {
    setPreset(p);
    if (p === "custom") return;
    const r = presetRange(p, today);
    setRange(r);
    setBucket(defaultBucket(r.from, r.to));
  }

  const num = (n: number) => new Intl.NumberFormat(loc).format(n);
  const cell = (c: Cell) => (c === null ? s.hidden(data?.k ?? 10) : num(c));
  const dayFmt = (d: string, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(loc, { ...opts, timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));
  const bucketLabel = (k: string) =>
    data?.bucket === "month"
      ? dayFmt(k, { month: "long", year: "numeric" })
      : data?.bucket === "week"
        ? `${lang === "en" ? "Week of" : "Semana del"} ${dayFmt(k, { day: "numeric", month: "short" })}`
        : dayFmt(k, { weekday: "short", day: "numeric", month: "short" });
  const periodText = `${dayFmt(range.from, { day: "numeric", month: "long", year: "numeric" })} – ${dayFmt(range.to, { day: "numeric", month: "long", year: "numeric" })}`;
  const nameOf = new Map(places.map((p) => [p.slug, p.name]));
  const country = (() => {
    try {
      const dn = new Intl.DisplayNames([lang], { type: "region" });
      return (k: string) => (k === "otros" ? s.otros : k === "sin_dato" ? s.sinDato : (dn.of(k) ?? k));
    } catch {
      return (k: string) => k;
    }
  })();

  if (failed && !data)
    return (
      <div className="flex flex-col items-start gap-3 py-10">
        <Note tone="error">{t.error}</Note>
        <button type="button" className="btn-outline" onClick={() => setAttempt((n) => n + 1)}>
          {t.retry}
        </button>
      </div>
    );

  const series = data ? fullSeries(data) : [];
  const seriesBars: Bar[] = series.map((x) => ({
    key: x.key,
    axis: data!.bucket === "month" ? dayFmt(x.key, { month: "short" }) : dayFmt(x.key, { day: "numeric", month: "short" }),
    label: bucketLabel(x.key),
    value: x.visits,
    display: x.visits === null ? s.hidden(data!.k) : `${num(x.visits)} ${s.kpis.visits.toLowerCase()} · ${num(x.people ?? 0)} ${s.kpis.people.toLowerCase()}`,
  }));

  const viewsBy = new Map(data?.views.map((v) => [v.slug, v.views]));
  const placeRows = data
    ? [...new Set([...data.places.map((p) => p.slug), ...data.views.map((v) => v.slug)])]
        .map((slug) => {
          const st = data.places.find((p) => p.slug === slug);
          return { slug, name: nameOf.get(slug) ?? slug, people: st ? st.people : 0, visits: st ? st.visits : 0, views: viewsBy.get(slug) ?? 0 };
        })
        .sort((a, b) => (b.people ?? -1) - (a.people ?? -1) || b.views - a.views)
    : [];
  const topBars: Bar[] = placeRows.slice(0, 10).map((p) => ({ key: p.slug, axis: "", label: p.name, value: p.people, display: cell(p.people) }));
  const hoodBars: Bar[] = (data?.neighborhoods ?? [])
    .map((h) => ({ key: h.slug, axis: "", label: neighborhoods.get(h.slug) ?? h.slug, value: h.people, display: cell(h.people) }))
    .sort((a, b) => (b.value ?? -1) - (a.value ?? -1));
  const weekdayBars: Bar[] = [1, 2, 3, 4, 5, 6, 7].map((d) => {
    const v = data?.weekdays.find((w) => w.key === String(d))?.people ?? 0;
    return { key: String(d), axis: "", label: s.weekdayNames[d - 1], value: v, display: cell(v) };
  });
  const daypartBars: Bar[] = ["manana", "mediodia", "tarde", "noche"].map((k) => {
    const v = data?.dayparts.find((w) => w.key === k)?.people ?? 0;
    return { key: k, axis: "", label: s.daypartNames[k], value: v, display: cell(v) };
  });
  const dimBars = (rows: { key: string; people: number }[], label: (k: string) => string): Bar[] =>
    rows.map((r) => ({ key: r.key, axis: "", label: label(r.key), value: r.people, display: num(r.people) }));

  const tag = `${city.slug}-${range.from}-${range.to}`;
  const hiddenTxt = `<${data?.k ?? 10}`;
  function csvSeries() {
    download(`mapin-visitas-${tag}.csv`, toCsv([s.table.period, s.table.visits, s.table.people], series.map((x) => [x.key, x.visits, x.people]), hiddenTxt));
  }
  function csvPlaces() {
    download(
      `mapin-sitios-${tag}.csv`,
      toCsv([s.table.place, s.table.hood, s.table.people, s.table.visits, s.table.views], placeRows.map((p) => {
        const hood = places.find((x) => x.slug === p.slug)?.neighborhood;
        return [p.name, hood ? (neighborhoods.get(hood) ?? hood) : "", p.people, p.visits, p.views];
      }), hiddenTxt),
    );
  }
  function csvProfile() {
    const rows: (string | number | null)[][] = [
      ...hoodBars.map((b) => [s.hoods, b.label, b.value]),
      ...weekdayBars.map((b) => [s.weekdays, b.label, b.value]),
      ...daypartBars.map((b) => [s.dayparts, b.label, b.value]),
      ...(data?.visitorTypes ?? []).map((r) => [s.typeTitle, s.visitorTypes[r.key] ?? r.key, r.people]),
      ...(data?.countries ?? []).map((r) => [s.countriesTitle, country(r.key), r.people]),
      ...(data?.ages ?? []).map((r) => [s.agesTitle, r.key === "otros" ? s.otros : r.key === "sin_dato" ? s.sinDato : r.key, r.people]),
    ];
    download(`mapin-perfil-${tag}.csv`, toCsv([s.table.key, "", s.table.people], rows, hiddenTxt));
  }

  const tot = data?.totals;
  const perPerson = tot && tot.people && tot.visits !== null ? (tot.visits / tot.people).toLocaleString(loc, { maximumFractionDigits: 1 }) : s.hidden(data?.k ?? 10);
  const printed = new Intl.DateTimeFormat(loc, { dateStyle: "long", timeZone: "Europe/Madrid" }).format(new Date());

  return (
    <div className="flex flex-col gap-5">
      {/* Cabecera que solo sale en el PDF. */}
      <header className="hidden print:block">
        <p className="text-[14px] font-bold text-marca-texto">Mapin</p>
        <h1 className="slab text-[28px] text-noche">{s.reportTitle(city.name)}</h1>
        <p className="text-[15px] text-noche">
          {periodText} · {s.printedOn(printed)}
        </p>
      </header>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between print:hidden">
        <div>
          <h1 className="slab text-[32px] text-noche sm:text-[40px]">{s.title}</h1>
          <p className="mt-1 text-[16px] text-noche">
            {city.name} · {periodText}
          </p>
        </div>
      </div>

      {api.demo && <Note>{s.simulated}</Note>}
      <p className="text-[15px] text-noche">{s.privacy(data?.k ?? 10)}</p>

      <div className="flex flex-col gap-3 print:hidden">
        <div role="group" aria-label={s.period} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
          {PRESETS.map((p) => (
            <button key={p} type="button" aria-pressed={preset === p} onClick={() => choose(p)} className={chip(preset === p)}>
              {s.presets[p]}
            </button>
          ))}
        </div>
        {preset === "custom" && (
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (custom.from && custom.to && custom.from <= custom.to) {
                setRange(custom);
                setBucket(defaultBucket(custom.from, custom.to));
              }
            }}
          >
            <label className="flex flex-col gap-1 text-[15px] font-bold text-noche">
              {s.from}
              <input type="date" value={custom.from} max={today} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} className={input} />
            </label>
            <label className="flex flex-col gap-1 text-[15px] font-bold text-noche">
              {s.to}
              <input type="date" value={custom.to} max={today} min={custom.from} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} className={input} />
            </label>
            <button type="submit" className="btn-primary">
              {s.apply}
            </button>
          </form>
        )}
      </div>

      {!data ? (
        <Spinner label={t.loading} />
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Kpi label={s.kpis.people} value={cell(tot!.people)} />
            <Kpi label={s.kpis.visits} value={cell(tot!.visits)} />
            <Kpi label={s.kpis.returning} value={cell(tot!.returning)} note={s.kpis.returningNote} />
            <Kpi label={s.kpis.perPerson} value={perPerson} />
            <Kpi label={s.kpis.views} value={num(tot!.views)} note={s.kpis.viewsNote} />
            <Kpi label={s.kpis.routes} value={cell(tot!.routesFinished)} note={s.kpis.routesNote(cell(tot!.routesStarted))} />
          </dl>

          <Card
            title={s.overTime}
            lead={s.overTimeLead}
            action={
              <div role="group" aria-label={s.granularity} className="flex gap-2 print:hidden">
                {(["day", "week", "month"] as Bucket[]).map((b) => (
                  <button key={b} type="button" aria-pressed={bucket === b} onClick={() => setBucket(b)} className={chip(bucket === b)}>
                    {s.buckets[b]}
                  </button>
                ))}
              </div>
            }
          >
            {series.length ? <ColumnChart bars={seriesBars} key={`${data.bucket}-${series.length}`} title={s.overTime} /> : <p className="text-gris">{s.empty}</p>}
          </Card>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Card
              title={s.topPlaces}
              lead={s.topPlacesLead}
              action={
                placeRows.length > 10 && (
                  <button type="button" aria-expanded={allPlaces} onClick={() => setAllPlaces((v) => !v)} className="btn-outline min-h-11 px-4 text-[15px] print:hidden">
                    {s.allPlaces}
                  </button>
                )
              }
            >
              {allPlaces ? (
                <div tabIndex={0} role="region" aria-label={s.allPlaces} className="relative -mx-5 overflow-x-auto px-5">
                  <table className="w-full min-w-[32rem] text-left text-[15px]">
                    <thead className="text-[14px] text-gris">
                      <tr>
                        <th className="py-2 pr-3 font-bold">{s.table.place}</th>
                        <th className="py-2 pr-3 text-right font-bold">{s.table.people}</th>
                        <th className="py-2 pr-3 text-right font-bold">{s.table.visits}</th>
                        <th className="py-2 text-right font-bold">{s.table.views}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gris-claro">
                      {placeRows.map((p) => (
                        <tr key={p.slug}>
                          <td className="py-2 pr-3 font-bold text-noche">{p.name}</td>
                          <td className="py-2 pr-3 text-right tabular-nums">{cell(p.people)}</td>
                          <td className="py-2 pr-3 text-right tabular-nums">{cell(p.visits)}</td>
                          <td className="py-2 text-right tabular-nums">{num(p.views)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : topBars.length ? (
                <BarList bars={topBars} />
              ) : (
                <p className="text-gris">{s.empty}</p>
              )}
            </Card>
            <Card title={s.hoods}>{hoodBars.length ? <BarList bars={hoodBars} /> : <p className="text-gris">{s.empty}</p>}</Card>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card title={s.weekdays}>
              <BarList bars={weekdayBars} />
            </Card>
            <Card title={s.dayparts}>
              <BarList bars={daypartBars} />
            </Card>
          </div>

          <Card title={s.profile} lead={s.profileLead}>
            <div className="grid gap-6 lg:grid-cols-3">
              {[
                { title: s.typeTitle, rows: dimBars(data.visitorTypes, (k) => s.visitorTypes[k] ?? k) },
                { title: s.countriesTitle, rows: dimBars(data.countries, country) },
                { title: s.agesTitle, rows: dimBars(data.ages, (k) => (k === "otros" ? s.otros : k === "sin_dato" ? s.sinDato : k)) },
              ].map((g) => (
                <div key={g.title} className="min-w-0">
                  <h3 className="mb-3 text-[16px] font-black text-noche">{g.title}</h3>
                  {g.rows.length ? <BarList bars={g.rows} /> : <p className="text-[15px] text-gris">{s.hidden(data.k)}</p>}
                </div>
              ))}
            </div>
          </Card>

          <Card title={s.download} lead={s.csvNote} className="print:hidden">
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn-outline" onClick={csvSeries}>
                {s.csvSeries}
              </button>
              <button type="button" className="btn-outline" onClick={csvPlaces}>
                {s.csvPlaces}
              </button>
              <button type="button" className="btn-outline" onClick={csvProfile}>
                {s.csvProfile}
              </button>
              <button type="button" className="btn-primary" onClick={() => window.print()}>
                {s.pdf}
              </button>
            </div>
            <p className="mt-2 text-[14px] text-gris">{s.pdfHint}</p>
          </Card>
        </>
      )}
    </div>
  );
}
