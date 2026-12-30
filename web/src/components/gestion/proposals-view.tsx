"use client";

import { useCallback, useEffect, useState } from "react";
import { useAppLang } from "@/i18n/app";
import { useGestionText } from "@/i18n/gestion";
import { blankPlace } from "@/lib/gestion/blank";
import { GestionFailure, type GestionApi, type Lists } from "@/lib/gestion/data";
import type { GestionCity, GestionPlace, Proposal } from "@/lib/gestion/types";
import { PlaceEditor } from "./place-editor";
import { Note, Spinner, chip, input, shadow } from "./ui";

/** Bandeja de propuestas: lo que suben colaboradores y el formulario público. El editor acepta o rechaza. */
/** Un sitio o evento nuevo sin punto (o un evento sin fechas) no se puede publicar: se completa antes en el editor. */
const needsPoint = (x: Proposal) =>
  x.isNew && ((x.data.kind !== "custom" && !x.data.location) || (x.data.kind === "event" && (!x.data.startsAt || !x.data.endsAt)));

export function ProposalsView({
  api,
  city,
  canEdit,
  neighborhoods,
  lists,
  onChanged,
}: {
  api: GestionApi;
  city: GestionCity;
  canEdit: boolean;
  neighborhoods: Map<string, string>;
  lists: Lists;
  onChanged: () => void;
}) {
  const t = useGestionText();
  const p = t.proposals;
  const [lang] = useAppLang();
  const loc = lang === "en" ? "en-GB" : "es-ES";
  const [status, setStatus] = useState<"pending" | "all">("pending");
  const [list, setList] = useState<Proposal[] | null>(null);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [editing, setEditing] = useState<Proposal | null>(null);

  const load = useCallback(() => {
    api.proposals(city.slug, status).then(setList, () => setMsg({ ok: false, text: t.error }));
  }, [api, city.slug, status, t.error]);
  useEffect(load, [load]);

  async function review(x: Proposal, accept: boolean) {
    setBusy(x.id);
    setMsg(null);
    try {
      await api.review(city, x.id, accept, notes[x.id] ?? "");
      setMsg({ ok: true, text: p.done(p.statuses[accept ? "accepted" : "rejected"]) });
      load();
      onChanged();
    } catch (err) {
      setMsg({ ok: false, text: t.editor.errors[err instanceof GestionFailure ? err.code : "unknown"] });
    } finally {
      setBusy(null);
    }
  }

  const when = (iso: string) => new Intl.DateTimeFormat(loc, { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Madrid" }).format(new Date(iso));
  const show = (k: string, v: unknown): string => {
    if (v === null || v === undefined || v === "") return p.empty;
    if (k === "startsAt" || k === "endsAt") return typeof v === "string" ? when(v) : String(v);
    if (k === "location" && typeof v === "object") {
      const l = v as { lat: number; lng: number };
      return `${l.lat}, ${l.lng}`;
    }
    if (k === "neighborhood" && typeof v === "string") return neighborhoods.get(v) ?? v;
    if (k === "kind" || k === "status") return (k === "kind" ? t.kinds : t.statuses)[String(v)] ?? String(v);
    if (k === "tip" && typeof v === "object") return (v as { text: string }).text;
    if (k === "sources" && Array.isArray(v)) return v.map((s: { label: string; url: string }) => `${s.label} (${s.url})`).join(" · ");
    if (Array.isArray(v)) return v.join(", ");
    if (typeof v === "boolean") return v ? t.people.yes : t.people.no;
    return String(v);
  };

  if (editing) {
    const base = editing.current ?? { ...blankPlace(editing.data.kind ?? "event"), status: "published" as const };
    return (
      <div className="flex flex-col gap-4">
        <Note tone="info">{p.editLead}</Note>
        <PlaceEditor
          api={api}
          city={city}
          lists={lists}
          original={{ ...base, ...editing.data, slug: editing.slug } as GestionPlace}
          isNew={!editing.current}
          canEdit={canEdit}
          onBack={() => setEditing(null)}
          onSaved={async () => {
            await api.review(city, editing.id, true, notes[editing.id] ?? "", false);
            setEditing(null);
            setMsg({ ok: true, text: p.done(p.statuses.accepted) });
            load();
            onChanged();
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="slab text-[32px] text-noche sm:text-[40px]">{p.title}</h1>
        <p className="mt-1 max-w-2xl text-[16px] text-noche">{canEdit ? p.lead : p.leadProposer}</p>
      </div>
      <div role="group" aria-label={p.title} className="flex gap-2">
        {(["pending", "all"] as const).map((s) => (
          <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)} className={chip(status === s)}>
            {s === "pending" ? p.pending : p.all}
          </button>
        ))}
      </div>
      <p role="status" className={`text-[15px] font-bold ${msg?.ok ? "text-marca-texto" : "text-error-texto"}`}>
        {msg?.text}
      </p>

      {!list ? (
        <Spinner label={t.loading} />
      ) : list.length === 0 ? (
        <p className={`rounded-[18px] bg-white p-6 text-[16px] text-gris ${shadow}`}>{status === "pending" ? p.none : p.noneAll}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {list.map((x) => {
            const fields = Object.keys(x.data).filter((k) => k !== "slug");
            const cur = x.current as (GestionPlace & Record<string, unknown>) | null;
            const name = (x.data.name as string | undefined) ?? cur?.name ?? x.slug;
            return (
              <li key={x.id} className={`rounded-[18px] bg-white p-5 text-noche ${shadow}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-[14px] font-bold ${x.isNew ? "bg-menta text-marca-texto" : "bg-aviso/30 text-noche"}`}>{x.isNew ? p.isNew : p.change}</span>
                      {x.data.kind && <span className="text-[14px] font-bold text-gris">{t.kinds[x.data.kind]}</span>}
                      {x.status !== "pending" && (
                        <span className={`rounded-full px-2.5 py-0.5 text-[14px] font-bold ${x.status === "accepted" ? "bg-menta text-marca-texto" : "bg-gris-claro text-gris"}`}>{p.statuses[x.status]}</span>
                      )}
                    </p>
                    <h2 className="mt-1.5 text-[21px] font-black">{name}</h2>
                    <p className="text-[14px] text-gris">
                      {x.channel === "formulario" ? p.viaForm : x.channel === "api" ? p.viaApi(x.source ?? "") : p.from(x.by)}
                      {x.source && x.channel === "gestion" ? ` · ${x.source}` : ""} · {when(x.at)}
                    </p>
                    {canEdit && (x.contactName || x.contact) && (
                      <p className="mt-1 text-[15px]">
                        <strong>{p.contact}:</strong> {[x.contactName, x.contact].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                </div>

                <div tabIndex={0} role="region" aria-label={name} className="relative -mx-5 mt-4 overflow-x-auto px-5">
                  <table className="w-full min-w-[30rem] text-left text-[15px]">
                    <thead className="text-[14px] text-gris">
                      <tr>
                        <th className="py-2 pr-4 font-bold">{p.field}</th>
                        {!x.isNew && <th className="py-2 pr-4 font-bold">{p.now}</th>}
                        <th className="py-2 font-bold">{p.proposed}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gris-claro align-top">
                      {fields.map((k) => {
                        const v = (x.data as Record<string, unknown>)[k];
                        const same = cur && JSON.stringify(cur[k] ?? null) === JSON.stringify(v ?? null);
                        return (
                          <tr key={k}>
                            <td className="py-2 pr-4 font-bold whitespace-nowrap">{t.editor.historyFields[k] ?? k}</td>
                            {!x.isNew && <td className="py-2 pr-4 text-gris">{cur ? show(k, cur[k]) : p.empty}</td>}
                            <td className={`py-2 ${same ? "text-gris" : "font-bold"}`}>{same ? p.unchanged : show(k, v)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {x.reviewNote && <p className="mt-3 text-[15px] text-gris">“{x.reviewNote}”</p>}

                {canEdit && x.status === "pending" && needsPoint(x) && (
                  <div className="mt-4">
                    <Note tone="aviso">{p.needsPoint}</Note>
                  </div>
                )}
                {canEdit && x.status === "pending" && (
                  <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                    <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-[15px] font-bold">
                      {p.note}
                      <input maxLength={300} value={notes[x.id] ?? ""} onChange={(e) => setNotes((n) => ({ ...n, [x.id]: e.target.value }))} className={input} />
                    </label>
                    <div className="flex flex-wrap gap-3">
                      {needsPoint(x) ? (
                        <button type="button" className="btn-primary" disabled={busy === x.id} onClick={() => setEditing(x)}>
                          {p.edit}
                        </button>
                      ) : (
                        <>
                          <button type="button" className="btn-primary" disabled={busy === x.id} onClick={() => review(x, true)}>
                            {x.isNew ? p.acceptNew : p.accept}
                          </button>
                          <button type="button" className="btn-outline" disabled={busy === x.id} onClick={() => setEditing(x)}>
                            {p.edit}
                          </button>
                        </>
                      )}
                      <button type="button" className="min-h-12 rounded-md px-3 text-[16px] font-bold text-error-texto hover:bg-error-fondo" disabled={busy === x.id} onClick={() => review(x, false)}>
                        {p.reject}
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {!canEdit && <Note tone="info">{t.roleHelp.colaborador}</Note>}
    </div>
  );
}
