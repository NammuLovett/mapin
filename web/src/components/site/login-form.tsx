"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useId, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { requestMagicLink } from "@/lib/auth";
import { applyPendingConsent, rememberPendingConsent } from "@/lib/consent";
import { isDemo } from "@/lib/env";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm({ lang, t }: { lang: Locale; t: Dictionary["login"] }) {
  const params = useSearchParams();
  const fromNeighborhood = params.get("motivo") === "barrio";
  // Solo rutas internas de la app (evita redirecciones abiertas).
  const next = params.get("next");
  const returnTo = next && /^\/(mapa|cartilla|cuenta)(\/|\?|$)/.test(next) ? next : "/mapa";
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<{ email: string; keptStamps: boolean } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const ids = { email: useId(), hint: useId(), error: useId(), consent: useId(), consentHelp: useId() };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setError(t.errorInvalidEmail);
      input.current?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      rememberPendingConsent(consent);
      const r = await requestMagicLink(value, returnTo);
      if (!r.ok) {
        setError(r.reason === "rate_limit" ? t.errorRateLimit : t.errorGeneric);
        return;
      }
      // Con sesión anónima el consentimiento se guarda ya; si no, al volver del enlace.
      await applyPendingConsent().catch(() => undefined);
      setSent({ email: value, keptStamps: r.keptStamps });
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div role="status" className="flex flex-col gap-2 rounded-[18px] bg-cartel-claro p-5">
        <h2 className="slab text-3xl">{t.sentTitle}</h2>
        <p>{t.sentText.replace("{email}", sent.email)}</p>
        {sent.keptStamps && <p className="font-bold">{t.sentKeepsStamps}</p>}
        {isDemo && <p className="text-sm">{t.demoNotice}</p>}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <p className="text-lg">{fromNeighborhood ? t.leadFromNeighborhood : t.lead}</p>
      {isDemo && <p className="rounded-[10px] border-2 border-dashed border-tinta/40 px-3 py-2 text-[15px]">{t.demoNotice}</p>}

      <div className="flex flex-col gap-1.5">
        <label htmlFor={ids.email} className="font-bold">
          {t.emailLabel}
        </label>
        <input
          ref={input}
          id={ids.email}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={error === t.errorInvalidEmail}
          aria-describedby={`${ids.hint}${error ? ` ${ids.error}` : ""}`}
          className="min-h-13 rounded-[10px] border-2 border-tinta bg-papel px-4 text-lg aria-invalid:border-rosa-texto"
        />
        <p id={ids.hint} className="text-sm text-niebla">
          {t.emailHint}
        </p>
        {error && (
          <p id={ids.error} role="alert" className="text-sm font-bold text-rosa-texto">
            {error}
          </p>
        )}
      </div>

      <fieldset className="rounded-[18px] bg-cartel-claro p-4">
        <legend className="px-1 text-sm font-bold">{t.consentLegend}</legend>
        <div className="flex gap-3">
          <input
            id={ids.consent}
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            aria-describedby={ids.consentHelp}
            className="mt-1 size-6 shrink-0 accent-tinta"
          />
          <label htmlFor={ids.consent}>{t.consentLabel}</label>
        </div>
        <p id={ids.consentHelp} className="mt-2 text-sm text-niebla">
          {t.consentHelp}
        </p>
      </fieldset>

      <button type="submit" className="btn-primary text-lg" disabled={busy} aria-busy={busy}>
        {busy ? t.submitting : t.submit}
      </button>

      <p className="text-sm text-niebla">
        {t.privacyBasic}{" "}
        <Link href={`/${lang}/privacy`} className="font-bold underline">
          {t.privacyLink}
        </Link>
        .
      </p>
      <Link href="/mapa" className="text-center font-bold text-tinta underline">
        {t.continueWithout}
      </Link>
    </form>
  );
}
