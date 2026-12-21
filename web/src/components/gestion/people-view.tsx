"use client";

import { useEffect, useState } from "react";
import { useAppLang } from "@/i18n/app";
import { useGestionText } from "@/i18n/gestion";
import type { GestionApi } from "@/lib/gestion/data";
import type { PeoplePage } from "@/lib/gestion/types";
import { Kpi, Note, Spinner, input, shadow } from "./ui";

/** Cuentas de Mapin para soporte. Solo Admin Mapin: las funciones de SQL lo comprueban también. */
export function PeopleView({ api }: { api: GestionApi }) {
  const t = useGestionText();
  const p = t.people;
  const [lang] = useAppLang();
  const loc = lang === "en" ? "en-GB" : "es-ES";
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState<PeoplePage | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    const id = setTimeout(() => {
      api.people(search, 0).then(
        (d) => live && (setPage(d), setFailed(false)),
        () => live && setFailed(true),
      );
    }, 250);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [api, search]);

  async function more() {
    if (!page) return;
    const next = await api.people(search, page.rows.length);
    setPage({ ...next, rows: [...page.rows, ...next.rows] });
  }

  const num = (n: number) => new Intl.NumberFormat(loc).format(n);
  const date = (iso: string | null) => (iso ? new Intl.DateTimeFormat(loc, { dateStyle: "medium", timeZone: "Europe/Madrid" }).format(new Date(iso)) : "—");

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="slab text-[32px] text-noche sm:text-[40px]">{p.title}</h1>
        <p className="mt-1 max-w-2xl text-[16px] text-noche">{p.lead}</p>
      </div>
      {api.demo && <Note>{p.simulated}</Note>}
      {failed && <Note tone="error">{t.error}</Note>}
      {!page ? (
        !failed && <Spinner label={t.loading} />
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi label={p.total} value={num(page.total)} />
            <Kpi label={p.accounts} value={num(page.accounts)} />
            <Kpi label={p.anonymous} value={num(page.anonymous)} />
            <Kpi label={p.consented} value={num(page.consented)} />
          </dl>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              setSearch(q);
            }}
          >
            <label htmlFor="buscar-persona" className="sr-only">
              {p.search}
            </label>
            <input id="buscar-persona" type="search" value={q} placeholder={p.search} onChange={(e) => (setQ(e.target.value), setSearch(e.target.value))} className={`${input} max-w-md`} />
          </form>
          <div tabIndex={0} role="region" aria-label={p.title} className={`relative -mx-5 overflow-x-auto rounded-[18px] bg-white px-5 sm:mx-0 ${shadow}`}>
            <table className="w-full min-w-[46rem] text-left text-[15px] text-noche">
              <thead className="text-[14px] text-gris">
                <tr>
                  {Object.values(p.cols).map((c) => (
                    <th key={c} className="py-3 pr-4 font-bold">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gris-claro">
                {page.rows.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-4 font-mono text-[14px]">{r.id.slice(0, 8)}</td>
                    <td className="py-2.5 pr-4">{r.email ?? <span className="text-gris">{p.anon}</span>}</td>
                    <td className="py-2.5 pr-4 whitespace-nowrap">{date(r.createdAt)}</td>
                    <td className="py-2.5 pr-4 whitespace-nowrap">{date(r.lastSeen)}</td>
                    <td className="py-2.5 pr-4 tabular-nums">{r.stamps}</td>
                    <td className="py-2.5 pr-4">{r.consent ? p.yes : p.no}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center gap-4">
            <p className="text-[15px] text-gris">{p.shown(page.rows.length, page.matches)}</p>
            {page.rows.length < page.matches && (
              <button type="button" className="btn-outline" onClick={more}>
                {p.more}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
