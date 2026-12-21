"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import { usePassport } from "./passport-provider";
import { useAppLang, useAppText } from "@/i18n/app";
import {
  AGE_BANDS,
  COUNTRIES,
  SPANISH_REGIONS,
  VISITOR_TYPES,
  clearDemoStats,
  emptyProfile,
  exportMyData,
  getAccount,
  getProfile,
  saveProfile,
  signOut,
  withoutStats,
  type Account,
  type AgeBand,
  type Profile,
  type VisitorType,
} from "@/lib/account";
import { deleteMyAccount, getConsent, setConsent } from "@/lib/consent";

type Msg = { text: string; tone: "ok" | "error" } | null;

const card = "rounded-2xl bg-white px-5 py-6 shadow-[0_12px_40px_-24px_rgb(41_50_65/0.5)] lg:px-7";
const field = "min-h-11 w-full rounded-md border-[1.5px] border-gris/50 bg-white px-3 text-[16px] text-noche disabled:bg-gris-claro disabled:text-gris";
const label = "text-[15px] font-bold text-noche";

/** Mi cuenta: estado de la cuenta, perfil, «Ayuda a tu ciudad» (consentimiento), descargar y borrar datos. */
export function AccountScreen() {
  const t = useAppText().account;
  const [lang] = useAppLang();
  const { demo } = usePassport();
  const [account, setAccount] = useState<Account | null>(null);
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [consent, setConsentState] = useState<boolean | null>(null);
  const [profileMsg, setProfileMsg] = useState<Msg>(null);
  const [helpMsg, setHelpMsg] = useState<Msg>(null);
  const [dataMsg, setDataMsg] = useState<Msg>(null);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [confirm, setConfirm] = useState("");
  const ids = { name: useId(), nameHint: useId(), toggle: useId(), visitor: useId(), country: useId(), region: useId(), age: useId(), confirm: useId() };

  useEffect(() => {
    let alive = true;
    Promise.all([getAccount(), getProfile(), getConsent("usage_profile")])
      .then(([a, p, c]) => {
        if (!alive) return;
        setAccount(a);
        setProfile(p);
        setConsentState(c ?? false);
      })
      .catch(() => alive && setProfileMsg({ text: t.error, tone: "error" }));
    return () => {
      alive = false;
    };
  }, [t.error]);

  const countryNames = useMemo(() => {
    const dn = new Intl.DisplayNames([lang], { type: "region" });
    return Object.fromEntries(COUNTRIES.map((c) => [c, c === "ZZ" ? t.otherCountry : (dn.of(c) ?? c)]));
  }, [lang, t.otherCountry]);

  const hasSession = account !== null && account.kind !== "none";
  const statsEnabled = consent === true && hasSession;

  async function toggleHelp() {
    const next = !consent;
    try {
      const r = await setConsent("usage_profile", next);
      if (r === "no_session") return setHelpMsg({ text: t.needsSession, tone: "error" });
      setConsentState(next);
      if (!next) {
        setProfile((p) => withoutStats(p));
        clearDemoStats();
      }
      setHelpMsg({ text: t.saved, tone: "ok" });
    } catch {
      setHelpMsg({ text: t.error, tone: "error" });
    }
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const r = await saveProfile(profile, consent === true);
      setProfileMsg(r === "saved" ? { text: t.saved, tone: "ok" } : { text: t.needsSession, tone: "error" });
    } catch {
      setProfileMsg({ text: t.error, tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function onDownload() {
    setDownloading(true);
    setDataMsg(null);
    try {
      const data = await exportMyData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `mapin-mis-datos-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setDataMsg({ text: t.downloadError, tone: "error" });
    } finally {
      setDownloading(false);
    }
  }

  async function onSignOut() {
    await signOut();
    setAccount({ kind: "none" });
    setProfile(emptyProfile);
    setConsentState(false);
    setProfileMsg({ text: t.signedOut, tone: "ok" });
  }

  async function onDelete(e: React.FormEvent) {
    e.preventDefault();
    if (confirm.trim().toUpperCase() !== t.deleteConfirmWord) return;
    try {
      await deleteMyAccount();
      setAccount({ kind: "none" });
      setProfile(emptyProfile);
      setConsentState(false);
      setConfirm("");
      setDataMsg({ text: t.deleted, tone: "ok" });
    } catch {
      setDataMsg({ text: t.error, tone: "error" });
    }
  }

  const stateText =
    demo ? t.stateDemo
    : account?.kind === "email" ? t.stateEmail(account.email)
    : account?.kind === "anonymous" ? t.stateAnonymous
    : account?.kind === "none" ? t.stateNone
    : "";

  return (
    <main className="flex flex-col lg:px-10 lg:py-10">
      <div className="lg:mx-auto lg:w-full lg:max-w-5xl">
        <header className="bg-menta px-5 pt-6 pb-7 text-noche lg:rounded-2xl lg:bg-noche lg:px-7 lg:py-7 lg:text-white">
          <h1 className="slab text-[36px] leading-tight">{t.title}</h1>
          <p className="mt-2 text-[17px]">{t.lead}</p>
        </header>

        <div className="flex flex-col gap-5 px-5 pt-6 pb-10 lg:grid lg:grid-cols-2 lg:items-start lg:px-0">
          <div className="flex flex-col gap-5">
            <section aria-labelledby="cuenta-estado" className={card}>
              <h2 id="cuenta-estado" className="text-[22px] font-black text-noche">{t.stateTitle}</h2>
              <p className="mt-2 min-h-6 text-[16px] leading-snug text-gris">{stateText}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                {!demo && account?.kind !== "email" && (
                  <Link href={`/${lang}/login?next=/cuenta`} className="btn-primary min-h-11 text-[16px]">
                    {t.addEmail}
                  </Link>
                )}
                {!demo && hasSession && (
                  <button type="button" onClick={onSignOut} className="btn-outline min-h-11 text-[16px]">
                    {t.signOut}
                  </button>
                )}
              </div>
            </section>

            <form onSubmit={onSave} aria-labelledby="cuenta-perfil" className={`${card} flex flex-col gap-4`}>
              <h2 id="cuenta-perfil" className="text-[22px] font-black text-noche">{t.profileTitle}</h2>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={ids.name} className={label}>{t.nameLabel}</label>
                <input
                  id={ids.name}
                  value={profile.displayName ?? ""}
                  onChange={(e) => setProfile({ ...profile, displayName: e.target.value })}
                  maxLength={40}
                  autoComplete="nickname"
                  aria-describedby={ids.nameHint}
                  className={field}
                />
                <p id={ids.nameHint} className="text-[14px] text-gris">{t.nameHint}</p>
              </div>

              <fieldset className="flex flex-col gap-4 border-t border-gris-claro pt-4" disabled={!statsEnabled}>
                <legend className="sr-only">{t.statsTitle}</legend>
                <div aria-hidden="true">
                  <p className="text-[17px] font-black text-noche">{t.statsTitle}</p>
                  <p className="mt-1 text-[14px] text-gris">{statsEnabled ? t.statsLead : t.statsOff}</p>
                </div>
                <p className="sr-only">{statsEnabled ? t.statsLead : t.statsOff}</p>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={ids.visitor} className={label}>{t.visitorLabel}</label>
                  <select
                    id={ids.visitor}
                    value={profile.visitorType ?? ""}
                    onChange={(e) => setProfile({ ...profile, visitorType: (e.target.value || null) as VisitorType | null })}
                    className={field}
                  >
                    <option value="">{t.noAnswer}</option>
                    {VISITOR_TYPES.map((v) => (
                      <option key={v} value={v}>{t.visitorTypes[v]}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={ids.country} className={label}>{t.countryLabel}</label>
                  <select
                    id={ids.country}
                    value={profile.homeCountry ?? ""}
                    onChange={(e) => setProfile({ ...profile, homeCountry: e.target.value || null, homeRegion: null })}
                    className={field}
                  >
                    <option value="">{t.noAnswer}</option>
                    {COUNTRIES.map((c) => (
                      <option key={c} value={c}>{countryNames[c]}</option>
                    ))}
                  </select>
                </div>
                {profile.homeCountry === "ES" && (
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={ids.region} className={label}>{t.regionLabel}</label>
                    <select
                      id={ids.region}
                      value={profile.homeRegion ?? ""}
                      onChange={(e) => setProfile({ ...profile, homeRegion: e.target.value || null })}
                      className={field}
                    >
                      <option value="">{t.noAnswer}</option>
                      {Object.entries(SPANISH_REGIONS).map(([code, name]) => (
                        <option key={code} value={code}>{name}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={ids.age} className={label}>{t.ageLabel}</label>
                  <select
                    id={ids.age}
                    value={profile.ageBand ?? ""}
                    onChange={(e) => setProfile({ ...profile, ageBand: (e.target.value || null) as AgeBand | null })}
                    className={field}
                  >
                    <option value="">{t.noAnswer}</option>
                    {AGE_BANDS.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                </div>
              </fieldset>

              <button type="submit" disabled={saving || !hasSession} className="btn-primary min-h-11 self-start text-[16px]">
                {saving ? t.saving : t.save}
              </button>
              <Status msg={profileMsg ?? (account?.kind === "none" ? { text: t.needsSession, tone: "error" } : null)} />
            </form>
          </div>

          <div className="flex flex-col gap-5">
            <section aria-labelledby="cuenta-ayuda" className={`${card} flex flex-col gap-4`}>
              <h2 id="cuenta-ayuda" className="text-[22px] font-black text-noche">{t.helpTitle}</h2>
              <p className="text-[16px] leading-relaxed text-noche">{t.helpLead}</p>
              <ul className="flex flex-col gap-1.5 text-[15px] text-gris">
                {t.helpPoints.map((p) => (
                  <li key={p} className="flex gap-2">
                    <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-marca" />
                    {p}
                  </li>
                ))}
              </ul>
              <details className="group rounded-xl border border-gris-claro px-4">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-bold text-marca-texto [&::-webkit-details-marker]:hidden">
                  {t.moreInfo}
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </summary>
                <ul className="flex flex-col gap-2 pb-4 text-[15px] leading-snug text-gris">
                  {t.moreInfoItems.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                  <li>
                    <Link href={`/${lang}/privacy`} className="font-bold text-marca-texto underline">{t.privacyLink}</Link>
                  </li>
                </ul>
              </details>
              <div className="flex items-center justify-between gap-4 rounded-xl bg-menta p-4">
                <p id={ids.toggle} className="text-[16px] font-bold text-noche">{t.helpToggle}</p>
                <button
                  type="button"
                  role="switch"
                  aria-checked={consent === true}
                  aria-labelledby={ids.toggle}
                  disabled={consent === null || !hasSession}
                  onClick={toggleHelp}
                  className={`min-h-11 min-w-28 shrink-0 ${consent ? "btn-primary" : "btn-outline"} text-[15px]`}
                >
                  {consent ? t.on : t.off}
                </button>
              </div>
              <Status msg={helpMsg} />
            </section>

            <section aria-labelledby="cuenta-datos" className={`${card} flex flex-col gap-4`}>
              <h2 id="cuenta-datos" className="text-[22px] font-black text-noche">{t.dataTitle}</h2>
              <p className="text-[16px] text-gris">{t.dataLead}</p>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={onDownload} disabled={downloading || !hasSession} className="btn-outline min-h-11 text-[16px]">
                  {downloading ? t.downloading : t.download}
                </button>
                <Link href={`/${lang}/privacy`} className="min-h-11 content-center text-[15px] font-bold text-marca-texto underline">
                  {t.privacyLink}
                </Link>
              </div>

              <form onSubmit={onDelete} className="flex flex-col gap-2 border-t border-gris-claro pt-4">
                <h3 className="text-[17px] font-black text-noche">{t.deleteTitle}</h3>
                <p className="text-[15px] text-gris">{t.deleteText}</p>
                <label htmlFor={ids.confirm} className={label}>{t.deleteConfirm}</label>
                <input
                  id={ids.confirm}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  autoComplete="off"
                  disabled={!hasSession}
                  className={field}
                />
                <button
                  type="submit"
                  disabled={!hasSession || confirm.trim().toUpperCase() !== t.deleteConfirmWord}
                  className="btn min-h-11 self-start border-[1.5px] border-error-texto bg-white text-[16px] text-error-texto disabled:opacity-50"
                >
                  {t.deleteButton}
                </button>
              </form>
              <Status msg={dataMsg} />
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}

function Status({ msg }: { msg: Msg }) {
  return (
    <p role="status" aria-live="polite" className={`min-h-6 text-[15px] font-bold ${msg?.tone === "error" ? "text-error-texto" : "text-marca-texto"}`}>
      {msg?.text ?? ""}
    </p>
  );
}
