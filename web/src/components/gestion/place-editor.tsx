"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useAppLang } from "@/i18n/app";
import { useGestionText } from "@/i18n/gestion";
import { formatDistance, distanceMeters } from "@/lib/geo";
import { GestionFailure, slugify, validatePlace, type GestionApi, type Lists } from "@/lib/gestion/data";
import { ceutaLocalToIso, isoToCeutaLocal } from "@/lib/gestion/time";
import type { GestionCity, GestionPlace, PlaceEdit } from "@/lib/gestion/types";
import { isRubro } from "@/lib/categories";
import type { PlaceKind, PlaceStatus } from "@/lib/types";
export { blankPlace } from "@/lib/gestion/blank";
import { Card, Field, Note, input } from "./ui";

const PointPicker = dynamic(() => import("./point-picker").then((m) => m.PointPicker), {
  ssr: false,
  loading: () => <div className="h-72 w-full rounded-[18px] bg-menta sm:h-96" />,
});

const STATUSES: PlaceStatus[] = ["published", "pending", "review", "stale", "archived"];
const LIMITS = { summary: 160, description: 600, more: 1500, howTo: 300, tip: 200, venue: 120, hours: 60 };

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function PlaceEditor({
  api,
  city,
  lists,
  original,
  isNew,
  canEdit,
  onSaved,
  onBack,
}: {
  api: GestionApi;
  city: GestionCity;
  lists: Lists;
  original: GestionPlace;
  isNew: boolean;
  canEdit: boolean;
  onSaved: (p: GestionPlace) => void;
  onBack: () => void;
}) {
  const t = useGestionText();
  const e = t.editor;
  const [lang] = useAppLang();
  const loc = lang === "en" ? "en-GB" : "es-ES";
  const [base, setBase] = useState(original);
  const [draft, setDraft] = useState(original);
  const [slugTouched, setSlugTouched] = useState(false);
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<PlaceEdit[] | null>(null);
  const [noTiles, setNoTiles] = useState(false);
  const dirty = !same(base, draft);
  const ro = !canEdit;

  useEffect(() => {
    if (isNew) return;
    let live = true;
    api.history(city.slug, base.slug).then((h) => live && setHistory(h), () => live && setHistory([]));
    return () => {
      live = false;
    };
  }, [api, city.slug, base.slug, base.updatedAt, isNew]);

  // Aviso del navegador si se cierra con cambios sin guardar.
  useEffect(() => {
    if (!dirty) return;
    const warn = (ev: BeforeUnloadEvent) => ev.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = <K extends keyof GestionPlace>(k: K, v: GestionPlace[K]) => {
    setState("idle");
    setError(null);
    setDraft((d) => ({ ...d, [k]: v }));
  };

  async function save(ev: React.FormEvent) {
    ev.preventDefault();
    if (ro) return;
    const bad = validatePlace(draft, city.center);
    if (bad) {
      setError(e.errors[bad]);
      return;
    }
    setState("saving");
    setError(null);
    try {
      const saved = await api.save(city, draft, isNew);
      setBase(saved);
      setDraft(saved);
      setState("saved");
      onSaved(saved);
    } catch (err) {
      setState("idle");
      setError(e.errors[err instanceof GestionFailure ? err.code : "unknown"]);
    }
  }

  const moved = base.location && draft.location ? distanceMeters(base.location, draft.location) : 0;
  const isEvent = draft.kind === "event";
  const field = (k: "summary" | "description" | "more" | "howTo", label: string, help?: string, rows = 3) => (
    <Field label={label} help={help} counter={e.chars((draft[k] ?? "").length, LIMITS[k])}>
      {(id, d) => (
        <textarea
          id={id}
          aria-describedby={d}
          rows={rows}
          maxLength={LIMITS[k]}
          disabled={ro}
          value={draft[k] ?? ""}
          onChange={(ev) => set(k, k === "summary" || k === "description" ? ev.target.value : ev.target.value || null)}
          className={`${input} py-2 leading-relaxed`}
        />
      )}
    </Field>
  );

  const fieldName = (f: string) => e.historyFields[f] ?? f;
  const when = (iso: string) => new Intl.DateTimeFormat(loc, { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Madrid" }).format(new Date(iso));

  return (
    <form onSubmit={save} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <button type="button" onClick={onBack} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-[15px] font-bold text-marca-texto hover:bg-white">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m15 18-6-6 6-6" />
            </svg>
            {e.back}
          </button>
          <h1 className="slab mt-1 text-[30px] text-noche sm:text-[36px]">{isNew ? `${e.newTitle}: ${t.kinds[draft.kind]}` : base.name}</h1>
          {!isNew && (
            <p className="mt-1 text-[15px] text-gris">
              {t.kinds[base.kind]} · {t.statuses[base.status]}
              {base.updatedAt ? ` · ${t.places.updated}: ${when(base.updatedAt)}` : ""}
            </p>
          )}
        </div>
      </div>

      {ro && <Note tone="info">{e.readOnly}</Note>}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          <Card title={e.sections.main}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label={e.name}>
                  {(id) => (
                    <input
                      id={id}
                      required
                      disabled={ro}
                      value={draft.name}
                      maxLength={120}
                      onChange={(ev) => {
                        const name = ev.target.value;
                        setDraft((d) => ({ ...d, name, slug: isNew && !slugTouched ? slugify(name) : d.slug }));
                        setState("idle");
                        setError(null);
                      }}
                      className={input}
                    />
                  )}
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label={e.slug} help={e.slugHelp}>
                  {(id, d) => (
                    <input
                      id={id}
                      aria-describedby={d}
                      disabled={ro || !isNew}
                      value={draft.slug}
                      onChange={(ev) => {
                        setSlugTouched(true);
                        set("slug", slugify(ev.target.value));
                      }}
                      className={`${input} font-mono text-[15px]`}
                    />
                  )}
                </Field>
              </div>
              <Field label={e.status} help={e.statusHelp}>
                {(id, d) => (
                  <select id={id} aria-describedby={d} disabled={ro} value={draft.status} onChange={(ev) => set("status", ev.target.value as PlaceStatus)} className={input}>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {t.statuses[s]}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label={e.neighborhood}>
                {(id) => (
                  <select id={id} disabled={ro} value={draft.neighborhood ?? ""} onChange={(ev) => set("neighborhood", ev.target.value || null)} className={input}>
                    <option value="">{e.noNeighborhood}</option>
                    {lists.neighborhoods.map((n) => (
                      <option key={n.slug} value={n.slug}>
                        {n.name}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              {isNew && !isEvent && (
                <Field label={e.kind}>
                  {(id) => (
                    <select id={id} value={draft.kind} onChange={(ev) => set("kind", ev.target.value as PlaceKind)} className={input}>
                      {(["fixed", "custom", "community"] as const).map((k) => (
                        <option key={k} value={k}>
                          {t.kinds[k]}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>
              )}
            </div>
            <fieldset className="mt-4">
              <legend className="text-[15px] font-bold text-noche">{e.categories}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {/* Los rubros y «comercio» solo tienen sentido en comercios. */}
                {lists.categories.filter((c) => draft.kind === "shop" || draft.categories.includes(c.slug) || (c.slug !== "comercio" && !isRubro(c.slug))).map((c) => {
                  const on = draft.categories.includes(c.slug);
                  return (
                    <label
                      key={c.slug}
                      className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-[15px] font-bold ${on ? "bg-menta text-marca-texto ring-[1.5px] ring-marca-boton" : "bg-white text-noche ring-[1.5px] ring-gris-claro"} ${ro ? "cursor-default opacity-80" : ""}`}
                    >
                      <input
                        type="checkbox"
                        className="size-4 accent-marca-boton"
                        disabled={ro}
                        checked={on}
                        onChange={() => set("categories", on ? draft.categories.filter((x) => x !== c.slug) : [...draft.categories, c.slug])}
                      />
                      {c.name}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </Card>

          {isEvent && (
            <Card title={e.sections.event}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={e.startsAt}>
                  {(id) => (
                    <input id={id} type="datetime-local" disabled={ro} value={isoToCeutaLocal(draft.startsAt)} onChange={(ev) => set("startsAt", ceutaLocalToIso(ev.target.value))} className={input} />
                  )}
                </Field>
                <Field label={e.endsAt}>
                  {(id) => (
                    <input id={id} type="datetime-local" disabled={ro} value={isoToCeutaLocal(draft.endsAt)} onChange={(ev) => set("endsAt", ceutaLocalToIso(ev.target.value))} className={input} />
                  )}
                </Field>
                <Field label={e.venue} help={e.venueHelp}>
                  {(id, d) => (
                    <input id={id} aria-describedby={d} disabled={ro} maxLength={LIMITS.venue} value={draft.venue ?? ""} onChange={(ev) => set("venue", ev.target.value || null)} className={input} />
                  )}
                </Field>
                <Field label={e.hours}>
                  {(id) => (
                    <input id={id} disabled={ro} maxLength={LIMITS.hours} value={draft.hours ?? ""} onChange={(ev) => set("hours", ev.target.value || null)} className={input} />
                  )}
                </Field>
              </div>
            </Card>
          )}

          <Card title={e.sections.texts} lead={e.textsNote}>
            <div className="flex flex-col gap-4">
              {field("summary", e.summary, e.summaryHelp, 2)}
              {field("description", e.description, undefined, 4)}
              {field("more", e.more, e.moreHelp, 6)}
              {field("howTo", e.howTo, undefined, 2)}
              <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
                <Field label={e.tip} counter={e.chars(draft.tip?.text.length ?? 0, LIMITS.tip)}>
                  {(id) => (
                    <textarea
                      id={id}
                      rows={2}
                      maxLength={LIMITS.tip}
                      disabled={ro}
                      value={draft.tip?.text ?? ""}
                      onChange={(ev) => set("tip", ev.target.value || draft.tip?.author ? { text: ev.target.value, author: draft.tip?.author ?? "" } : null)}
                      className={`${input} py-2`}
                    />
                  )}
                </Field>
                <Field label={e.tipAuthor}>
                  {(id) => (
                    <input
                      id={id}
                      disabled={ro}
                      maxLength={60}
                      value={draft.tip?.author ?? ""}
                      onChange={(ev) => set("tip", ev.target.value || draft.tip?.text ? { text: draft.tip?.text ?? "", author: ev.target.value } : null)}
                      className={input}
                    />
                  )}
                </Field>
              </div>
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-5">
          <Card title={e.sections.place} lead={draft.kind === "custom" ? undefined : e.mapHelp}>
            <div className="flex flex-col gap-4">
              {draft.kind !== "custom" && (
                <>
                  <PointPicker
                    value={draft.location}
                    origin={base.location}
                    radius={draft.checkInRadius}
                    center={city.center}
                    zoom={city.zoom}
                    disabled={ro}
                    label={e.mapLabel(draft.name || t.kinds[draft.kind])}
                    pinLabel={e.pinLabel}
                    onChange={(p) => set("location", p)}
                    onTilesFailed={() => setNoTiles(true)}
                  />
                  {noTiles && <Note tone="info">{e.noTiles}</Note>}
                  {moved >= 1 && (
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="text-[15px] font-bold text-noche" aria-live="polite">
                        {e.moved(formatDistance(moved))}
                      </p>
                      <button type="button" onClick={() => set("location", base.location)} className="btn-outline min-h-11 px-4 text-[15px]">
                        {e.undoMove}
                      </button>
                    </div>
                  )}
                </>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                {(["lat", "lng"] as const).map((k) => (
                  <Field key={k} label={e[k]}>
                    {(id) => (
                      <input
                        id={id}
                        inputMode="decimal"
                        disabled={ro}
                        value={draft.location?.[k] ?? ""}
                        onChange={(ev) => {
                          const v = Number(ev.target.value.replace(",", "."));
                          if (ev.target.value === "" && k === "lat") return set("location", null);
                          if (Number.isFinite(v)) set("location", { lat: draft.location?.lat ?? city.center[1], lng: draft.location?.lng ?? city.center[0], [k]: v });
                        }}
                        className={`${input} tabular-nums`}
                      />
                    )}
                  </Field>
                ))}
                <Field label={e.radius} help={e.radiusHelp}>
                  {(id, d) => (
                    <input
                      id={id}
                      aria-describedby={d}
                      type="number"
                      min={20}
                      max={500}
                      step={10}
                      disabled={ro}
                      value={draft.checkInRadius}
                      onChange={(ev) => set("checkInRadius", Math.min(500, Math.max(0, Number(ev.target.value) || 0)))}
                      className={`${input} tabular-nums`}
                    />
                  )}
                </Field>
                <Field label={e.wind}>
                  {(id) => (
                    <select id={id} disabled={ro} value={draft.bestWithWind ?? ""} onChange={(ev) => set("bestWithWind", (ev.target.value || null) as GestionPlace["bestWithWind"])} className={input}>
                      <option value="">{e.windNone}</option>
                      {(["levante", "poniente"] as const).map((w) => (
                        <option key={w} value={w}>
                          {e.windNames[w]}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>
              </div>
              <label className="flex min-h-11 items-center gap-3 text-[15px] font-bold text-noche">
                <input type="checkbox" className="size-5 accent-marca-boton" disabled={ro} checked={draft.indoor} onChange={(ev) => set("indoor", ev.target.checked)} />
                {e.indoor}
              </label>
              {draft.photo && <p className="text-[14px] text-gris">{e.photoNote}</p>}
            </div>
          </Card>

          <Card title={e.sections.sources}>
            <ul className="flex flex-col gap-3">
              {draft.sources.map((s, i) => (
                <li key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                  <Field label={e.sourceLabel}>
                    {(id) => (
                      <input id={id} disabled={ro} value={s.label} onChange={(ev) => set("sources", draft.sources.map((x, j) => (j === i ? { ...x, label: ev.target.value } : x)))} className={input} />
                    )}
                  </Field>
                  <Field label={e.sourceUrl}>
                    {(id) => (
                      <input id={id} type="url" disabled={ro} value={s.url} onChange={(ev) => set("sources", draft.sources.map((x, j) => (j === i ? { ...x, url: ev.target.value } : x)))} className={input} />
                    )}
                  </Field>
                  {!ro && (
                    <button type="button" onClick={() => set("sources", draft.sources.filter((_, j) => j !== i))} className="min-h-11 rounded-md px-3 text-[15px] font-bold text-error-texto hover:bg-error-fondo">
                      {e.removeSource}
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {!ro && (
              <button type="button" onClick={() => set("sources", [...draft.sources, { label: "", url: "" }])} className="btn-outline mt-3 min-h-11 px-4 text-[15px]">
                {e.addSource}
              </button>
            )}
          </Card>

          {!isNew && (
            <Card title={e.sections.history}>
              {history === null ? null : history.length === 0 ? (
                <p className="text-[15px] text-gris">{e.historyEmpty}</p>
              ) : (
                <ol className="flex flex-col gap-3">
                  {history.slice(0, 12).map((h, i) => (
                    <li key={i} className="border-l-[3px] border-marca pl-3 text-[15px]">
                      <p className="font-bold text-noche">
                        {when(h.at)} <span className="font-normal text-gris">{e.historyBy(h.by)}</span>
                      </p>
                      <p className="text-noche">
                        {h.action === "create"
                          ? e.historyCreated
                          : `${e.historyChanged}: ${[...new Set(Object.keys(h.changes).map(fieldName))].join(", ")}`}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          )}
        </div>
      </div>

      {!ro && (
        <div className="sticky bottom-0 z-10 -mx-5 flex flex-wrap items-center gap-3 border-t border-gris-claro bg-white/95 px-5 py-3 backdrop-blur lg:-mx-8 lg:px-8">
          <button type="submit" disabled={state === "saving" || (!dirty && !isNew)} className="btn-primary">
            {state === "saving" ? e.saving : isNew ? e.create : e.save}
          </button>
          {dirty && (
            <button type="button" onClick={() => setDraft(base)} className="btn-outline">
              {e.discard}
            </button>
          )}
          <p role="status" className="text-[15px] font-bold">
            {error ? <span className="text-error-texto">{error}</span> : state === "saved" ? <span className="text-marca-texto">{e.saved}</span> : dirty ? <span className="text-gris">{e.unsaved}</span> : null}
          </p>
        </div>
      )}
    </form>
  );
}
