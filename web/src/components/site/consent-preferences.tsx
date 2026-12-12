"use client";

import { useEffect, useId, useState } from "react";
import type { Dictionary } from "@/i18n";
import { deleteMyAccount, getConsent, setConsent } from "@/lib/consent";

type Status = { kind: "idle" } | { kind: "saved" } | { kind: "error" } | { kind: "no_session" } | { kind: "deleted" };

/** Ver, cambiar y retirar el consentimiento de análisis de uso; borrar la cuenta. */
export function ConsentPreferences({ t }: { t: Dictionary["consent"] }) {
  const [granted, setGranted] = useState<boolean | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [confirm, setConfirm] = useState("");
  const ids = { toggle: useId(), help: useId(), confirm: useId() };

  useEffect(() => {
    getConsent("usage_profile")
      .then((v) => {
        if (v === null) setStatus({ kind: "no_session" });
        setGranted(v ?? false);
      })
      .catch(() => setStatus({ kind: "error" }));
  }, []);

  async function save(next: boolean) {
    setGranted(next);
    try {
      const r = await setConsent("usage_profile", next);
      setStatus({ kind: r === "saved" ? "saved" : "no_session" });
    } catch {
      setStatus({ kind: "error" });
    }
  }

  async function onDelete(e: React.FormEvent) {
    e.preventDefault();
    if (confirm.trim().toUpperCase() !== t.deleteConfirmWord) return;
    try {
      await deleteMyAccount();
      setStatus({ kind: "deleted" });
      setGranted(false);
    } catch {
      setStatus({ kind: "error" });
    }
  }

  const message =
    status.kind === "saved" ? t.saved : status.kind === "error" ? t.error : status.kind === "no_session" ? t.needsSession : status.kind === "deleted" ? t.deleted : "";

  return (
    <section aria-labelledby="preferencias" className="flex flex-col gap-4 rounded-[18px] bg-marea p-5">
      <h2 id="preferencias" className="text-2xl leading-tight font-extrabold">
        {t.title}
      </h2>
      <p>{t.lead}</p>

      <div className="flex items-start justify-between gap-4">
        <div>
          <p id={ids.toggle} className="font-bold">
            {t.profilingLabel}
          </p>
          <p id={ids.help} className="text-sm text-niebla">
            {t.profilingHelp}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={granted === true}
          aria-labelledby={ids.toggle}
          aria-describedby={ids.help}
          disabled={granted === null || status.kind === "no_session"}
          onClick={() => save(!granted)}
          className={`btn min-h-11 min-w-28 border-2 border-estrecho text-[15px] ${granted ? "bg-estrecho text-papel" : "bg-papel text-estrecho"}`}
        >
          {granted ? t.on : t.off}
        </button>
      </div>

      <p role="status" aria-live="polite" className="min-h-6 text-sm font-bold">
        {message}
      </p>

      <form onSubmit={onDelete} className="flex flex-col gap-2 border-t-2 border-dashed border-tinta/30 pt-4">
        <h3 className="font-extrabold">{t.deleteTitle}</h3>
        <p className="text-sm">{t.deleteText}</p>
        <label htmlFor={ids.confirm} className="text-sm font-bold">
          {t.deleteConfirm}
        </label>
        <input
          id={ids.confirm}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="off"
          className="min-h-11 rounded-[10px] border-2 border-tinta bg-papel px-3"
        />
        <button
          type="submit"
          className="btn min-h-11 border-2 border-sello-texto bg-papel text-sello-texto"
          disabled={confirm.trim().toUpperCase() !== t.deleteConfirmWord}
        >
          {t.deleteButton}
        </button>
      </form>
    </section>
  );
}
