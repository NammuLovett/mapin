"use client";

import { useState } from "react";
import { CAMPAIGN_DAYS, CAMPAIGN_FIRST_DAY, demoCampaign, demoShops, simulatePurchases } from "@/data/camara-demo";
import { useAppLang } from "@/i18n/app";
import { useCamaraText } from "@/i18n/camara";
import { campaignStats, rowsInWeek, toCsv } from "@/lib/campaign-stats";
import { BarList, ColumnChart } from "./charts";

const WEEKS = Math.ceil(CAMPAIGN_DAYS / 7);
// Datos simulados con semilla fija: se calculan una vez al cargar el módulo.
const ALL = simulatePurchases();
const SHOPS = demoShops.map((s) => ({ slug: s.slug, name: s.name, rubro: s.rubro }));
const OPTS = { firstDay: CAMPAIGN_FIRST_DAY, days: CAMPAIGN_DAYS, distinctShops: demoCampaign.distinctShops };
const TOTAL = campaignStats(ALL, SHOPS, OPTS);

function download(name: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Kpi({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-[18px] bg-white p-4 shadow-[0_8px_24px_-12px_rgb(41_50_65/0.25)]">
      <dt className="text-[14px] font-bold text-gris">{label}</dt>
      <dd className="slab mt-1 text-[30px] text-noche tabular-nums">{value}</dd>
      {note && <dd className="text-[14px] text-gris">{note}</dd>}
    </div>
  );
}

function Card({ id, title, lead, children }: { id: string; title: string; lead?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="min-w-0 rounded-[18px] bg-white p-5 text-noche shadow-[0_8px_24px_-12px_rgb(41_50_65/0.25)]">
      <h3 id={id} className="text-[21px] font-black">
        {title}
      </h3>
      {lead && <p className="mt-1 text-[15px] text-gris">{lead}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function PanelView() {
  const t = useCamaraText();
  const p = t.panel;
  const [lang] = useAppLang();
  const loc = lang === "en" ? "en-GB" : "es-ES";
  const [week, setWeek] = useState<number | null>(null);
  const [byWeek, setByWeek] = useState(false);

  const rows = rowsInWeek(ALL, CAMPAIGN_FIRST_DAY, week);
  const s = campaignStats(rows, SHOPS, OPTS);
  // El sorteo siempre se cuenta sobre toda la campaña.
  const total = TOTAL;

  const eur = (n: number, digits = 0) =>
    new Intl.NumberFormat(loc, { style: "currency", currency: "EUR", maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n);
  const num = (n: number) => new Intl.NumberFormat(loc).format(n);
  const dShort = (d: string) => new Intl.DateTimeFormat(loc, { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));
  const dLong = (d: string) =>
    new Intl.DateTimeFormat(loc, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));

  const days = week === null ? s.byDay : s.byDay.slice((week - 1) * 7, week * 7);
  const timeBars =
    byWeek && week === null
      ? s.byWeek.map((w) => ({ key: `w${w.week}`, axis: p.week(w.week), label: `${p.week(w.week)} (${dShort(w.from)})`, value: w.purchases, display: `${p.purchasesUnit(w.purchases)} · ${eur(w.amount)}` }))
      : days.map((d, i) => ({
          key: d.day,
          axis: week !== null || i % 7 === 0 ? dShort(d.day) : "",
          label: dLong(d.day),
          value: d.purchases,
          display: `${p.purchasesUnit(d.purchases)} · ${eur(d.amount)}`,
        }));

  const rubroName = (r: string) => t.rubros[r] ?? r;
  const tag = week === null ? "campana" : `semana-${week}`;

  function csvPurchases() {
    const shopBy = new Map(demoShops.map((x) => [x.slug, x]));
    download(
      `mapin-ejemplo-compras-${tag}.csv`,
      toCsv(
        [p.date, p.cols.shop, p.cols.rubro, p.cols.amount],
        rows.map((r) => [r.day, shopBy.get(r.shop)!.name, rubroName(shopBy.get(r.shop)!.rubro), r.amount]),
      ),
    );
  }
  function csvShops() {
    download(
      `mapin-ejemplo-comercios-${tag}.csv`,
      toCsv(
        [p.cols.shop, p.cols.rubro, p.cols.purchases, p.cols.amount, p.cols.ticket, p.cols.people],
        s.byShop.map((x) => [x.name, rubroName(x.rubro), x.purchases, x.amount, x.purchases ? Math.round((x.amount / x.purchases) * 100) / 100 : 0, x.people]),
      ),
    );
  }

  const chip = (on: boolean) =>
    `min-h-11 rounded-md px-3.5 text-[15px] font-bold whitespace-nowrap transition-colors duration-150 ${on ? "bg-marca-boton text-white" : "bg-white text-noche hover:bg-menta"}`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="slab text-[28px] text-noche">{p.title}</h2>
          <p className="text-[15px] text-noche">
            {demoCampaign.name} · <span className="rounded bg-white px-1.5 py-0.5 font-bold">{t.example}</span>
          </p>
        </div>
        <p className="rounded-md bg-aviso/25 px-3 py-2 text-[15px] font-bold text-noche lg:max-w-md">{p.simulated}</p>
      </div>

      <div role="group" aria-label={p.period} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
        <button type="button" aria-pressed={week === null} onClick={() => setWeek(null)} className={chip(week === null)}>
          {p.all}
        </button>
        {Array.from({ length: WEEKS }, (_, i) => (
          <button key={i} type="button" aria-pressed={week === i + 1} onClick={() => setWeek(i + 1)} className={chip(week === i + 1)}>
            {p.week(i + 1)}
          </button>
        ))}
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <Kpi label={p.kpis.purchases} value={num(s.purchases)} />
        <Kpi label={p.kpis.amount} value={eur(s.amount)} />
        <Kpi label={p.kpis.ticket} value={eur(s.avgTicket, 2)} />
        <Kpi label={p.kpis.participants} value={num(s.participants)} />
        <Kpi label={p.kpis.qualified} value={num(total.qualified)} note={week === null ? p.kpis.qualifiedNote(demoCampaign.distinctShops) : p.kpis.qualifiedWhole} />
        <Kpi label={p.kpis.shops} value={p.kpis.shopsOf(s.shopsWithSales, demoShops.length)} />
      </dl>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card id="por-dia" title={byWeek && week === null ? p.byTimeWeek : p.byTime}>
          {week === null && (
            <div role="group" aria-label={p.granularity} className="mb-3 flex gap-2">
              <button type="button" aria-pressed={!byWeek} onClick={() => setByWeek(false)} className={chip(!byWeek)}>
                {p.day}
              </button>
              <button type="button" aria-pressed={byWeek} onClick={() => setByWeek(true)} className={chip(byWeek)}>
                {p.weekShort}
              </button>
            </div>
          )}
          <ColumnChart bars={timeBars} key={timeBars.length} title={byWeek && week === null ? p.byTimeWeek : p.byTime} />
          <details className="mt-3 text-[15px]">
            <summary className="min-h-11 cursor-pointer py-2 font-bold text-marca-texto">{p.showTable}</summary>
            <table className="mt-2 w-full text-left tabular-nums">
              <thead>
                <tr className="border-b border-gris-claro text-gris">
                  <th className="py-1 font-bold">{p.date}</th>
                  <th className="py-1 text-right font-bold">{p.cols.purchases}</th>
                  <th className="py-1 text-right font-bold">{p.cols.amount}</th>
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.day} className="border-b border-gris-claro/60">
                    <td className="py-1">{dLong(d.day)}</td>
                    <td className="py-1 text-right">{num(d.purchases)}</td>
                    <td className="py-1 text-right">{eur(d.amount, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </Card>

        <Card id="embudo" title={p.funnelTitle} lead={p.funnelLead}>
          <BarList
            highlight={`f${demoCampaign.distinctShops}`}
            bars={s.funnel.map((f) => ({
              key: `f${f.shops}`,
              axis: "",
              label: p.funnelBar(f.shops, demoCampaign.distinctShops),
              value: f.people,
              display: num(f.people),
            }))}
          />
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card id="por-rubro" title={p.rubroTitle}>
          <BarList
            bars={s.byRubro.map((r) => ({ key: r.rubro, axis: "", label: rubroName(r.rubro), value: r.amount, display: eur(r.amount) }))}
          />
        </Card>

        <Card id="comercios" title={p.shopsTitle}>
          <div className="-mx-5 overflow-x-auto px-5" tabIndex={0} role="group" aria-labelledby="comercios">
            <table className="w-full min-w-[34rem] text-left text-[15px] tabular-nums">
              <thead>
                <tr className="border-b border-gris-claro text-gris">
                  <th className="py-1.5 font-bold">{p.cols.shop}</th>
                  <th className="py-1.5 font-bold">{p.cols.rubro}</th>
                  <th className="py-1.5 pl-3 text-right font-bold">{p.cols.purchases}</th>
                  <th className="py-1.5 pl-3 text-right font-bold">{p.cols.amount}</th>
                  <th className="py-1.5 pl-3 text-right font-bold">{p.cols.ticket}</th>
                  <th className="py-1.5 pl-3 text-right font-bold">{p.cols.people}</th>
                </tr>
              </thead>
              <tbody>
                {s.byShop.map((x) => (
                  <tr key={x.slug} className="border-b border-gris-claro/60">
                    <td className="py-1.5 font-bold text-noche">{x.name}</td>
                    <td className="py-1.5">{rubroName(x.rubro)}</td>
                    <td className="py-1.5 pl-3 text-right">{num(x.purchases)}</td>
                    <td className="py-1.5 pl-3 text-right">{eur(x.amount)}</td>
                    <td className="py-1.5 pl-3 text-right">{x.purchases ? eur(x.amount / x.purchases, 2) : "—"}</td>
                    <td className="py-1.5 pl-3 text-right">{num(x.people)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card id="descargas" title={p.downloads} lead={p.csvNote}>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={csvPurchases} className="min-h-12 rounded-md bg-marca-boton px-5 text-[16px] font-bold text-white transition-colors duration-150 hover:bg-marca-hover">
              {p.csvPurchases}
            </button>
            <button type="button" onClick={csvShops} className="min-h-12 rounded-md border border-marca-boton bg-white px-5 text-[16px] font-bold text-marca-texto transition-colors duration-150 hover:bg-menta">
              {p.csvShops}
            </button>
          </div>
        </Card>
        <Card id="sorteo" title={p.draw}>
          <p className="text-[17px] leading-snug">{p.drawLead(total.qualified)}</p>
        </Card>
      </div>
    </div>
  );
}
