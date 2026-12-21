"use client";

import { useCallback, useEffect, useState } from "react";
import { useAppLang } from "@/i18n/app";
import { useGestionText } from "@/i18n/gestion";
import { GestionFailure, type GestionApi } from "@/lib/gestion/data";
import type { IntakeKey } from "@/lib/gestion/types";
import { Card, Field, Note, input } from "./ui";

/** Entrada automática: claves por fuente y cómo conectar un formulario externo. Solo admin y editor. */
export function IntakeCard({ api, city }: { api: GestionApi; city: string }) {
  const t = useGestionText();
  const a = t.data.api;
  const [lang] = useAppLang();
  const [keys, setKeys] = useState<IntakeKey[] | null>(null);
  const [label, setLabel] = useState("");
  const [fresh, setFresh] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const endpoint = typeof location === "undefined" ? "/api/propuestas" : `${location.origin}/api/propuestas`;

  const load = useCallback(() => {
    api.intakeKeys(city).then(setKeys, () => setKeys([]));
  }, [api, city]);
  useEffect(load, [load]);

  const errText = (e: unknown) => t.editor.errors[e instanceof GestionFailure ? e.code : "unknown"] ?? t.editor.errors.unknown;
  const when = (iso: string) => new Intl.DateTimeFormat(lang === "es" ? "es-ES" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Madrid" }).format(new Date(iso));

  async function create(ev: React.FormEvent) {
    ev.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      setFresh(await api.createIntakeKey(city, label));
      setLabel("");
      load();
    } catch (e) {
      setMsg({ ok: false, text: errText(e) });
    } finally {
      setBusy(false);
    }
  }

  async function revoke(id: number) {
    if (confirm !== id) return setConfirm(id);
    setConfirm(null);
    try {
      await api.revokeIntakeKey(city, id);
      setMsg({ ok: true, text: a.revoked });
      load();
    } catch (e) {
      setMsg({ ok: false, text: errText(e) });
    }
  }

  const example = `curl -X POST ${endpoint} \\
  -H "Authorization: Bearer ${fresh ?? "mapin_…"}" \\
  -H "Content-Type: application/json" \\
  -d '{"nombre": "Concierto de Reyes", "fecha": "05/01/2027", "hora": "19:00",
       "lugar": "Plaza de los Reyes", "descripcion": "Villancicos y marchas.",
       "enlace": "https://…", "contacto": "asociacion@…"}'`;

  return (
    <Card title={a.title} lead={a.lead}>
      <div className="flex flex-col gap-5">
        {api.demo && <Note tone="info">{a.demo}</Note>}

        <div className="flex flex-col gap-1.5">
          <p className="text-[15px] font-bold">{a.address}</p>
          <p className="font-mono text-[15px] break-all text-noche">POST {endpoint}</p>
        </div>

        <div>
          <h3 className="text-[17px] font-black">{a.howTitle}</h3>
          <ol className="mt-2 flex list-decimal flex-col gap-1.5 pl-5 text-[15px]">
            {a.how.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ol>
          <p className="mt-3 text-[15px] text-gris">{a.keyWhere}</p>
          <p className="mt-1.5 text-[15px] text-gris">{a.tolerant}</p>
          <p className="mt-1.5 text-[15px] text-gris">{a.limits}</p>
        </div>

        <div>
          <p className="text-[15px] font-bold">{a.example}</p>
          <pre tabIndex={0} aria-label={a.example} className="mt-1.5 overflow-x-auto rounded-md bg-noche p-4 text-[14px] leading-relaxed text-white">
            <code>{example}</code>
          </pre>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-[17px] font-black">{a.keys}</h3>
          {fresh && (
            <div className="flex flex-col gap-2 rounded-md bg-menta p-4">
              <p className="text-[15px] font-bold text-marca-texto">{a.created}</p>
              <p className="font-mono text-[15px] break-all text-noche">{fresh}</p>
              <button
                type="button"
                className="btn-outline self-start"
                onClick={async () => {
                  await navigator.clipboard?.writeText(fresh);
                  setMsg({ ok: true, text: a.copied });
                }}
              >
                {a.copyKey}
              </button>
            </div>
          )}
          {keys && keys.length === 0 && <p className="text-[15px] text-gris">{a.none}</p>}
          {keys && keys.length > 0 && (
            <ul className="flex flex-col divide-y divide-gris-claro">
              {keys.map((k) => (
                <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-[16px] font-bold">{k.label}</p>
                    <p className="text-[14px] text-gris">
                      <span className="font-mono">{k.prefix}…</span> · {k.lastUsedAt ? a.lastUsed(when(k.lastUsedAt)) : a.neverUsed}
                      {k.today > 0 ? ` · ${a.today(k.today)}` : ""}
                    </p>
                  </div>
                  <button type="button" onClick={() => revoke(k.id)} className="min-h-11 rounded-md px-3 text-[15px] font-bold text-error-texto hover:bg-error-fondo">
                    {confirm === k.id ? a.revokeConfirm : a.revoke}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={create} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <Field label={a.label}>
                {(id) => <input id={id} maxLength={80} value={label} onChange={(e) => setLabel(e.target.value)} placeholder={a.labelPlaceholder} className={input} />}
              </Field>
            </div>
            <button type="submit" disabled={busy} className="btn-primary">
              {a.create}
            </button>
          </form>
          <p role="status" className={`text-[15px] font-bold ${msg?.ok ? "text-marca-texto" : "text-error-texto"}`}>
            {msg?.text}
          </p>
        </div>
      </div>
    </Card>
  );
}
