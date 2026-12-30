"use client";

import { useEffect, useMemo, useState } from "react";
import { useGestionText } from "@/i18n/gestion";
import { GestionFailure, type GestionApi } from "@/lib/gestion/data";
import { exportCsv, exportJson, parseImport, planImport, templateCsv, templateJson, type ImportItem, type PlanRow } from "@/lib/gestion/transfer";
import type { GestionCity, GestionPlace } from "@/lib/gestion/types";
import { IntakeCard } from "./intake-card";
import { Card, Field, Note, download, input, shadow } from "./ui";

const ACTION_CLS: Record<PlanRow["action"], string> = {
  new: "bg-menta text-marca-texto",
  update: "bg-aviso/30 text-noche",
  same: "bg-gris-claro text-gris",
  error: "bg-error-fondo text-error-texto",
};

/** Exportar todo, plantillas, importar con vista previa y el enlace al formulario público. */
export function DataView({
  api,
  city,
  places,
  canEdit,
  onImported,
}: {
  api: GestionApi;
  city: GestionCity;
  places: GestionPlace[];
  canEdit: boolean;
  onImported: () => void;
}) {
  const t = useGestionText();
  const d = t.data;
  const [file, setFile] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [plan, setPlan] = useState<PlanRow[] | null>(null);
  const [source, setSource] = useState("");
  const [asProposals, setAsProposals] = useState(!canEdit);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [over, setOver] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const formUrl = typeof location === "undefined" ? "/proponer" : `${location.origin}/proponer`;

  useEffect(() => {
    let live = true;
    import("qrcode").then((Q) => Q.toDataURL(formUrl, { margin: 1, width: 360, color: { dark: "#293241", light: "#ffffff" } })).then((u) => live && setQr(u));
    return () => {
      live = false;
    };
  }, [formUrl]);

  const stamp = new Date().toISOString().slice(0, 10);
  const counts = useMemo(() => {
    const c = { new: 0, update: 0, same: 0, error: 0 };
    for (const r of plan ?? []) c[r.action]++;
    return c;
  }, [plan]);
  const toSend = (plan ?? []).filter((r) => r.action === "new" || r.action === "update");

  async function read(f: File) {
    setResult(null);
    setPlan(null);
    setParseError(null);
    setFile(f.name);
    const text = await f.text();
    const parsed = parseImport(text, f.name);
    if ("error" in parsed) return setParseError(d.parseErrors[parsed.error]);
    setPlan(planImport(parsed.items, places, city.center));
    if (!source) setSource(f.name);
  }

  async function send() {
    if (!toSend.length) return;
    setBusy(true);
    setResult(null);
    const items: ImportItem[] = toSend.map((r) => r.item);
    try {
      if (asProposals || !canEdit) {
        const n = await api.propose(city.slug, items, source.trim());
        setResult({ ok: true, text: d.sent(n) });
      } else {
        const r = await api.importPlaces(city, items);
        setResult({ ok: true, text: d.applied(r.created, r.updated) });
        onImported();
      }
      setPlan(null);
      setFile(null);
    } catch (err) {
      const code = err instanceof GestionFailure ? err.code : "unknown";
      const row = err instanceof Error ? /row (\d+)/.exec(err.message)?.[1] : undefined;
      const msg = t.editor.errors[code] ?? t.editor.errors.unknown;
      setResult({ ok: false, text: row ? d.rowFailed(String(toSend[Number(row) - 1]?.n ?? row), msg) : msg });
    } finally {
      setBusy(false);
    }
  }

  const rowError = (r: PlanRow) => (r.error ? (d.rowErrors[r.error] ?? t.editor.errors[r.error] ?? r.error) : "");
  const fieldName = (f: string) => t.editor.historyFields[f] ?? f;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="slab text-[32px] text-noche sm:text-[40px]">{d.title}</h1>
        <p className="mt-1 max-w-2xl text-[16px] text-noche">{d.lead}</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title={d.export} lead={d.exportLead}>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-primary" onClick={() => download(`mapin-${city.slug}-sitios-${stamp}.json`, exportJson(city.slug, places), "application/json")}>
              {d.exportJson}
            </button>
            <button type="button" className="btn-outline" onClick={() => download(`mapin-${city.slug}-sitios-${stamp}.csv`, exportCsv(places))}>
              {d.exportCsv}
            </button>
          </div>
        </Card>
        <Card title={d.templates} lead={d.templateHelp}>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-outline" onClick={() => download("mapin-plantilla.json", templateJson(city.slug, d.help), "application/json")}>
              {d.templateJson}
            </button>
            <button type="button" className="btn-outline" onClick={() => download("mapin-plantilla.csv", templateCsv())}>
              {d.templateCsv}
            </button>
          </div>
        </Card>
      </div>

      <Card title={d.import} lead={canEdit ? d.importLead : d.importLeadProposer}>
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            const f = e.dataTransfer.files[0];
            if (f) read(f);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[18px] border-2 border-dashed px-5 py-8 text-center transition-colors duration-150 ${over ? "border-marca-boton bg-menta" : "border-gris-claro bg-white hover:bg-menta/50"}`}
        >
          <span className="btn-outline pointer-events-none">{d.choose}</span>
          <span className="text-[15px] text-gris">{d.drop} · JSON · CSV</span>
          <input
            type="file"
            accept=".json,.csv,application/json,text/csv"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) read(f);
              e.target.value = "";
            }}
          />
        </label>

        {file && <p className="mt-3 text-[15px] font-bold text-noche">{d.file(file)}</p>}
        {parseError && (
          <div className="mt-3">
            <Note tone="error">{parseError}</Note>
          </div>
        )}

        {plan && (
          <div className="mt-4 flex flex-col gap-4">
            <dl className="flex flex-wrap gap-2">
              {(["new", "update", "same", "error"] as const).map((k) => (
                <div key={k} className={`rounded-md px-3 py-1.5 text-[15px] font-bold ${ACTION_CLS[k]}`}>
                  <dt className="inline">{d.summary[k]}: </dt>
                  <dd className="inline tabular-nums">{counts[k]}</dd>
                </div>
              ))}
            </dl>
            <div tabIndex={0} role="region" aria-label={d.import} className={`relative max-h-[28rem] overflow-auto rounded-[18px] bg-white ring-1 ring-gris-claro ${shadow}`}>
              <table className="w-full min-w-[36rem] text-left text-[15px] text-noche">
                <thead className="sticky top-0 bg-white text-[14px] text-gris">
                  <tr>
                    <th className="px-4 py-2.5 font-bold">{d.cols.row}</th>
                    <th className="py-2.5 pr-4 font-bold">{d.cols.name}</th>
                    <th className="py-2.5 pr-4 font-bold">{d.cols.action}</th>
                    <th className="py-2.5 pr-4 font-bold">{d.cols.fields}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gris-claro">
                  {plan.map((r) => (
                    <tr key={r.n}>
                      <td className="px-4 py-2 tabular-nums text-gris">{r.n}</td>
                      <td className="py-2 pr-4">
                        <span className="block font-bold">{r.name || "—"}</span>
                        <span className="block font-mono text-[13px] text-gris">{r.slug || "—"}</span>
                      </td>
                      <td className="py-2 pr-4">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[14px] font-bold whitespace-nowrap ${ACTION_CLS[r.action]}`}>{d.summary[r.action]}</span>
                      </td>
                      <td className="py-2 pr-4 text-[14px]">{r.action === "error" ? <span className="font-bold text-error-texto">{rowError(r)}</span> : r.fields.map(fieldName).join(", ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {counts.error > 0 && <p className="text-[15px] text-noche">{d.skipped(counts.error)}</p>}
            <div className="grid gap-4 md:grid-cols-2 md:items-end">
              {(asProposals || !canEdit) && (
                <Field label={d.source} help={d.sourceHelp}>
                  {(id, h) => <input id={id} aria-describedby={h} maxLength={120} value={source} onChange={(e) => setSource(e.target.value)} className={input} />}
                </Field>
              )}
              {canEdit && (
                <label className="flex min-h-11 items-center gap-3 text-[15px] font-bold text-noche">
                  <input type="checkbox" className="size-5 accent-marca-boton" checked={asProposals} onChange={(e) => setAsProposals(e.target.checked)} />
                  {d.sendAsProposals}
                </label>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="btn-primary" disabled={!toSend.length || busy} onClick={send}>
                {busy ? d.applying : asProposals || !canEdit ? d.send(toSend.length) : d.apply(toSend.length)}
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() => {
                  setPlan(null);
                  setFile(null);
                }}
              >
                {d.clear}
              </button>
            </div>
          </div>
        )}
        <p role="status" className={`mt-3 text-[15px] font-bold ${result?.ok ? "text-marca-texto" : "text-error-texto"}`}>
          {result?.text}
        </p>
      </Card>

      <Card title={d.form} lead={d.formLead}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          {qr && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt={d.qrAlt} width={160} height={160} className="size-40 shrink-0 rounded-md ring-1 ring-gris-claro" />
          )}
          <div className="flex min-w-0 flex-col gap-3">
            <p className="font-mono text-[15px] break-all text-noche">{formUrl}</p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="btn-outline"
                onClick={async () => {
                  await navigator.clipboard?.writeText(formUrl);
                  setCopied(true);
                }}
              >
                {d.copy}
              </button>
              <a href="/proponer" target="_blank" rel="noopener" className="btn-primary">
                {d.open}
              </a>
            </div>
            <p role="status" className="text-[15px] font-bold text-marca-texto">
              {copied ? d.copied : ""}
            </p>
          </div>
        </div>
      </Card>
      {canEdit && <IntakeCard api={api} city={city.slug} />}
    </div>
  );
}
