"use client";

import { useCallback, useEffect, useState } from "react";
import { useAppLang } from "@/i18n/app";
import { useGestionText } from "@/i18n/gestion";
import { GestionFailure, type GestionApi } from "@/lib/gestion/data";
import type { GestionCity, StaffMember } from "@/lib/gestion/types";
import { Card, Field, Note, Spinner, input, shadow } from "./ui";

/** Quién entra en la gestión de cada ciudad. Solo Admin Mapin. */
export function TeamView({ api, cities }: { api: GestionApi; cities: GestionCity[] }) {
  const t = useGestionText();
  const m = t.team;
  const [lang] = useAppLang();
  const loc = lang === "en" ? "en-GB" : "es-ES";
  const [list, setList] = useState<StaffMember[] | null>(null);
  const [email, setEmail] = useState("");
  const [org, setOrg] = useState("");
  const [city, setCity] = useState(cities[0]?.slug ?? "");
  const [role, setRole] = useState<"editor" | "lector" | "colaborador">("editor");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);

  const load = useCallback(() => {
    api.staff().then(setList, () => setMsg({ ok: false, text: t.error }));
  }, [api, t.error]);
  useEffect(load, [load]);

  async function grant(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await api.grant(email.trim(), city, role, org.trim());
      setEmail("");
      setOrg("");
      setMsg({ ok: true, text: m.granted });
      load();
    } catch (err) {
      setMsg({ ok: false, text: t.editor.errors[err instanceof GestionFailure ? err.code : "unknown"] });
    }
  }

  async function revoke(s: StaffMember) {
    const key = `${s.email}|${s.city}`;
    if (confirm !== key) return setConfirm(key);
    setConfirm(null);
    await api.revoke(s.email, s.city);
    load();
  }

  const date = (iso: string) => new Intl.DateTimeFormat(loc, { dateStyle: "medium", timeZone: "Europe/Madrid" }).format(new Date(iso));

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="slab text-[32px] text-noche sm:text-[40px]">{m.title}</h1>
        <p className="mt-1 max-w-2xl text-[16px] text-noche">{m.lead}</p>
      </div>
      {api.demo && <Note>{m.simulated}</Note>}

      {!list ? (
        <Spinner label={t.loading} />
      ) : list.length === 0 ? (
        <p className="rounded-[18px] bg-white p-6 text-gris">{m.none}</p>
      ) : (
        <div tabIndex={0} role="region" aria-label={m.title} className={`relative -mx-5 overflow-x-auto rounded-[18px] bg-white px-5 sm:mx-0 ${shadow}`}>
          <table className="w-full min-w-[44rem] text-left text-[15px] text-noche">
            <thead className="text-[14px] text-gris">
              <tr>
                {Object.values(m.cols).map((c) => (
                  <th key={c} className="py-3 pr-4 font-bold">
                    {c}
                  </th>
                ))}
                <th className="py-3">
                  <span className="sr-only">{m.revoke}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gris-claro">
              {list.map((s) => {
                const key = `${s.email}|${s.city}`;
                return (
                  <tr key={key}>
                    <td className="py-2.5 pr-4 font-bold">{s.email}</td>
                    <td className="py-2.5 pr-4">{s.cityName}</td>
                    <td className="py-2.5 pr-4">{t.roles[s.role]}</td>
                    <td className="py-2.5 pr-4">{s.organization ?? "—"}</td>
                    <td className="py-2.5 pr-4 whitespace-nowrap">{date(s.createdAt)}</td>
                    <td className="py-1.5 text-right">
                      <button
                        type="button"
                        onClick={() => revoke(s)}
                        onBlur={() => setConfirm((c) => (c === key ? null : c))}
                        className={`min-h-11 rounded-md px-3 text-[15px] font-bold whitespace-nowrap ${confirm === key ? "bg-error-texto text-white" : "text-error-texto hover:bg-error-fondo"}`}
                      >
                        {confirm === key ? m.revokeConfirm(s.email) : m.revoke}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Card title={m.add}>
        <form onSubmit={grant} className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 xl:items-start">
          <Field label={m.email} help={m.emailHelp}>
            {(id, d) => <input id={id} aria-describedby={d} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={input} />}
          </Field>
          <Field label={m.organization}>{(id) => <input id={id} value={org} maxLength={80} onChange={(e) => setOrg(e.target.value)} className={input} />}</Field>
          <Field label={t.city}>
            {(id) => (
              <select id={id} value={city} onChange={(e) => setCity(e.target.value)} className={input}>
                {cities.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label={m.role} help={t.roleHelp[role]}>
            {(id, d) => (
              <select id={id} aria-describedby={d} value={role} onChange={(e) => setRole(e.target.value as "editor" | "lector" | "colaborador")} className={input}>
                <option value="editor">{t.roles.editor}</option>
                <option value="colaborador">{t.roles.colaborador}</option>
                <option value="lector">{t.roles.lector}</option>
              </select>
            )}
          </Field>
          <div className="flex flex-wrap items-center gap-3 md:col-span-2 xl:col-span-4">
            <button type="submit" className="btn-primary">
              {m.grant}
            </button>
            <p role="status" className={`text-[15px] font-bold ${msg?.ok ? "text-marca-texto" : "text-error-texto"}`}>
              {msg?.text}
            </p>
          </div>
        </form>
      </Card>
    </div>
  );
}
