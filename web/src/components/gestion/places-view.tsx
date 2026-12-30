"use client";

import { useMemo, useState } from "react";
import { useAppLang } from "@/i18n/app";
import { useGestionText } from "@/i18n/gestion";
import type { GestionPlace } from "@/lib/gestion/types";
import type { PlaceStatus } from "@/lib/types";
import { StatusPill, chip, input, shadow } from "./ui";

type When = "upcoming" | "past" | "all";

/** Lista de sitios (o de eventos) con búsqueda y filtros. Al pulsar uno se abre su ficha de edición. */
export function PlacesView({
  places,
  events,
  neighborhoods,
  canEdit,
  onOpen,
  onNew,
  now,
}: {
  places: GestionPlace[];
  events: boolean;
  neighborhoods: Map<string, string>;
  canEdit: boolean;
  onOpen: (slug: string) => void;
  onNew: () => void;
  now: number;
}) {
  const t = useGestionText();
  const p = t.places;
  const [lang] = useAppLang();
  const loc = lang === "en" ? "en-GB" : "es-ES";
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<PlaceStatus | "all">("all");
  const [when, setWhen] = useState<When>("upcoming");

  const list = useMemo(() => {
    const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const needle = norm(q.trim());
    let out = places.filter((x) => (events ? x.kind === "event" : x.kind !== "event"));
    if (needle) out = out.filter((x) => norm(x.name).includes(needle) || x.slug.includes(needle));
    if (status !== "all") out = out.filter((x) => x.status === status);
    if (events) {
      const ended = (x: GestionPlace) => (x.endsAt ? Date.parse(x.endsAt) < now : false);
      if (when !== "all") out = out.filter((x) => (when === "past" ? ended(x) : !ended(x)));
      out = [...out].sort((a, b) => {
        const d = Date.parse(a.startsAt ?? "") - Date.parse(b.startsAt ?? "");
        return when === "past" ? -d : d;
      });
    }
    return out;
  }, [places, events, q, status, when, now]);

  const date = (iso: string | null, withTime = false) =>
    iso
      ? new Intl.DateTimeFormat(loc, { day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}), timeZone: "Europe/Madrid" }).format(new Date(iso))
      : "";
  const range = (x: GestionPlace) => {
    const a = date(x.startsAt);
    const b = date(x.endsAt);
    return a === b ? a : `${a} – ${b}`;
  };

  const statuses: (PlaceStatus | "all")[] = ["all", "published", "pending", "review", "stale", "archived"];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="slab text-[32px] text-noche sm:text-[40px]">{events ? p.titleEvents : p.titlePlaces}</h1>
          <p className="mt-1 max-w-2xl text-[16px] text-noche">{events ? p.leadEvents : p.leadPlaces}</p>
        </div>
        {canEdit && (
          <button type="button" onClick={onNew} className="btn-primary shrink-0">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            {events ? p.newEvent : p.newPlace}
          </button>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <label className="sr-only" htmlFor="buscar-sitio">
          {p.search}
        </label>
        <input id="buscar-sitio" type="search" placeholder={p.search} value={q} onChange={(e) => setQ(e.target.value)} className={`${input} max-w-md`} />
        {events && (
          <div role="group" aria-label={p.when} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:px-0">
            {(["upcoming", "past", "all"] as When[]).map((w) => (
              <button key={w} type="button" aria-pressed={when === w} onClick={() => setWhen(w)} className={chip(when === w)}>
                {w === "upcoming" ? p.upcoming : w === "past" ? p.past : p.all}
              </button>
            ))}
          </div>
        )}
        <div role="group" aria-label={p.status} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
          {statuses.map((s) => (
            <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)} className={chip(status === s)}>
              {s === "all" ? p.all : t.statuses[s]}
            </button>
          ))}
        </div>
        <p className="text-[15px] font-bold text-gris" aria-live="polite">
          {p.count(list.length)}
        </p>
      </div>

      {list.length === 0 ? (
        <p className="rounded-[18px] bg-white p-6 text-[16px] text-gris">{p.none}</p>
      ) : (
        <ul className={`divide-y divide-gris-claro overflow-hidden rounded-[18px] bg-white ${shadow}`}>
          {list.map((x) => (
            <li key={x.slug}>
              <button
                type="button"
                onClick={() => onOpen(x.slug)}
                className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 text-left transition-colors duration-150 hover:bg-menta/60 focus-visible:bg-menta/60 md:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,1.2fr)_auto]"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[16px] font-black text-noche">{x.name}</span>
                  <span className="block truncate text-[14px] text-gris">{events ? x.venue ?? x.summary : x.summary || "—"}</span>
                </span>
                <span className="hidden text-[15px] text-noche md:block">{events ? range(x) : t.kinds[x.kind]}</span>
                <span className="hidden truncate text-[15px] text-noche md:block">
                  {(x.neighborhood && neighborhoods.get(x.neighborhood)) || (x.location ? "—" : p.noLocation)}
                </span>
                <span className="row-span-2 md:row-span-1">
                  <StatusPill status={x.status} label={t.statuses[x.status]} />
                </span>
                <span className="text-[14px] text-gris md:hidden">
                  {events ? range(x) : t.kinds[x.kind]}
                  {x.neighborhood && neighborhoods.get(x.neighborhood) ? ` · ${neighborhoods.get(x.neighborhood)}` : ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
