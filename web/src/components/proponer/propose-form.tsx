"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/site/brand-logo";
import { Field, Note, input, shadow } from "@/components/gestion/ui";
import { PointPicker } from "@/components/gestion/point-picker";
import { GestionFailure, proposePublic } from "@/lib/gestion/data";
import { isDemo } from "@/lib/env";
import { ceutaLocalToIso } from "@/lib/gestion/time";
import { useGestionText } from "@/i18n/gestion";
import { useAppLang } from "@/i18n/app";
import type { FormCity } from "./proponer-client";

type Kind = "event" | "fixed";
type Point = { lat: number; lng: number };

/** Formulario público: lo que se manda queda pendiente en «Propuestas» hasta que la ciudad lo revisa. */
export function ProposeForm({ city }: { city: FormCity }) {
  const t = useGestionText();
  const f = t.form;
  const [lang, setLang] = useAppLang();
  const [kind, setKind] = useState<Kind>("event");
  const [name, setName] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [venue, setVenue] = useState("");
  const [hours, setHours] = useState("");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [point, setPoint] = useState<Point | null>(null);
  const [noTiles, setNoTiles] = useState(false);
  const [sourceUrl, setSourceUrl] = useState("");
  const [contactName, setContactName] = useState("");
  const [contact, setContact] = useState("");
  const [trap, setTrap] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const openedAt = useRef(0);
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    openedAt.current = Date.now();
  }, []);

  function fail(code: string) {
    setError(f.errors[code] ?? f.errors.unknown);
    setState("idle");
    requestAnimationFrame(() => errorRef.current?.focus());
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setError(null);
    // Los robots rellenan el campo oculto o mandan en menos de 3 s: se les da las gracias y no se guarda nada.
    if (trap || Date.now() - openedAt.current < 3000) {
      setState("sent");
      return;
    }
    if (name.trim().length < 3) return fail("name_required");
    const s = kind === "event" ? ceutaLocalToIso(startsAt) : null;
    const e = kind === "event" ? ceutaLocalToIso(endsAt) : null;
    if (kind === "event" && (!s || !e || Date.parse(e) <= Date.parse(s))) return fail("event_dates_required");
    setState("sending");
    try {
      await proposePublic(
        city.slug,
        {
          kind,
          name: name.trim(),
          startsAt: s,
          endsAt: e,
          venue: kind === "event" ? venue.trim() || null : null,
          hours: hours.trim() || null,
          summary: summary.trim() || null,
          description: description.trim() || null,
          location: point,
          sourceUrl: /^https?:\/\//i.test(sourceUrl.trim()) ? sourceUrl.trim() : null,
        },
        contactName.trim(),
        contact.trim(),
      );
      setState("sent");
      window.scrollTo({ top: 0 });
    } catch (err) {
      fail(err instanceof GestionFailure ? err.code : "unknown");
    }
  }

  function reset() {
    setName("");
    setStartsAt("");
    setEndsAt("");
    setVenue("");
    setHours("");
    setSummary("");
    setDescription("");
    setPoint(null);
    setSourceUrl("");
    openedAt.current = Date.now();
    setState("idle");
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[720px] flex-col gap-6 px-4 py-6 sm:py-10">
      <header className="flex items-center justify-between gap-4">
        <BrandLogo label="Mapin" className="h-10 w-auto sm:h-12" />
        <button
          type="button"
          onClick={() => setLang(lang === "es" ? "en" : "es")}
          lang={lang === "es" ? "en" : "es"}
          title={t.langLabel}
          className="min-h-11 rounded-md px-2 text-[15px] font-bold text-marca-texto hover:bg-menta"
        >
          {t.lang}
        </button>
      </header>

      <main lang={lang} className={`rounded-[18px] bg-white p-5 sm:p-8 ${shadow}`}>
        {state === "sent" ? (
          <div className="flex flex-col items-start gap-5" role="status">
            <h1 className="text-[28px] leading-tight font-black">{f.thanks}</h1>
            {isDemo && <Note tone="info">{f.demo}</Note>}
            <button type="button" onClick={reset} className="btn-primary min-h-11 px-5 text-[16px]">
              {f.another}
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="flex flex-col gap-6">
            <div>
              <h1 className="text-[28px] leading-tight font-black sm:text-[34px]">{f.title}</h1>
              <p className="mt-2 text-[17px] text-gris">{f.lead(city.name)}</p>
            </div>
            {isDemo && <Note tone="info">{f.demo}</Note>}

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 text-[15px] font-bold">{f.kind}</legend>
              <div className="flex flex-wrap gap-2">
                {(["event", "fixed"] as Kind[]).map((k) => (
                  <label
                    key={k}
                    className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-md border-[1.5px] px-4 text-[16px] font-bold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-marca-boton ${kind === k ? "border-marca-boton bg-menta text-marca-texto" : "border-gris-claro text-noche"}`}
                  >
                    <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="size-4 accent-marca-boton" />
                    {f.kinds[k]}
                  </label>
                ))}
              </div>
            </fieldset>

            <Field label={f.name} counter={`${name.length}/120`}>
              {(id) => (
                <input
                  id={id}
                  required
                  maxLength={120}
                  value={name}
                  onChange={(ev) => setName(ev.target.value)}
                  placeholder={kind === "event" ? f.namePlaceholderEvent : f.namePlaceholderPlace}
                  className={input}
                  autoComplete="off"
                />
              )}
            </Field>

            {kind === "event" && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={f.startsAt}>
                    {(id) => <input id={id} type="datetime-local" required value={startsAt} onChange={(ev) => setStartsAt(ev.target.value)} className={input} />}
                  </Field>
                  <Field label={f.endsAt}>
                    {(id) => <input id={id} type="datetime-local" required min={startsAt || undefined} value={endsAt} onChange={(ev) => setEndsAt(ev.target.value)} className={input} />}
                  </Field>
                </div>
                <Field label={f.venue}>
                  {(id) => <input id={id} maxLength={120} value={venue} onChange={(ev) => setVenue(ev.target.value)} placeholder={f.venuePlaceholder} className={input} />}
                </Field>
              </>
            )}

            <Field label={f.hours}>
              {(id) => <input id={id} maxLength={120} value={hours} onChange={(ev) => setHours(ev.target.value)} className={input} />}
            </Field>

            <Field label={f.summary} counter={`${summary.length}/200`}>
              {(id) => <input id={id} maxLength={200} value={summary} onChange={(ev) => setSummary(ev.target.value)} className={input} />}
            </Field>

            <Field label={f.description} counter={`${description.length}/2000`}>
              {(id) => (
                <textarea id={id} maxLength={2000} rows={4} value={description} onChange={(ev) => setDescription(ev.target.value)} className={`${input} py-2`} />
              )}
            </Field>

            <div className="flex flex-col gap-2">
              <p className="text-[15px] font-bold">{f.place}</p>
              <p className="text-[14px] text-gris">{f.placeHelp}</p>
              <PointPicker
                value={point}
                origin={null}
                radius={0}
                center={city.center}
                zoom={city.zoom}
                disabled={state === "sending"}
                label={f.mapLabel}
                pinLabel={f.pinLabel}
                onChange={setPoint}
                onTilesFailed={() => setNoTiles(true)}
              />
              {noTiles && <Note tone="info">{f.noTiles}</Note>}
              {point && (
                <button type="button" onClick={() => setPoint(null)} className="btn-outline min-h-11 self-start px-4 text-[15px]">
                  {f.clearPoint}
                </button>
              )}
            </div>

            <Field label={f.sourceUrl} help={f.sourceHelp}>
              {(id, help) => (
                <input id={id} type="url" inputMode="url" maxLength={300} value={sourceUrl} onChange={(ev) => setSourceUrl(ev.target.value)} aria-describedby={help} placeholder="https://" className={input} />
              )}
            </Field>

            <fieldset className="flex flex-col gap-4 rounded-md bg-menta/50 p-4">
              <legend className="sr-only">{f.contactTitle}</legend>
              <p aria-hidden="true" className="text-[17px] font-black">
                {f.contactTitle}
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={f.contactName}>
                  {(id) => <input id={id} maxLength={120} autoComplete="organization" value={contactName} onChange={(ev) => setContactName(ev.target.value)} className={input} />}
                </Field>
                <Field label={f.contact}>
                  {(id) => <input id={id} maxLength={160} autoComplete="email" value={contact} onChange={(ev) => setContact(ev.target.value)} className={input} />}
                </Field>
              </div>
              <p className="text-[14px] text-gris">
                {f.contactHelp}{" "}
                <Link href={`/${lang}/privacy`} className="font-bold text-marca-texto underline underline-offset-2">
                  {f.privacy}
                </Link>
              </p>
            </fieldset>

            {/* Campo trampa para robots: fuera de la vista y del orden de tabulación. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label>
                {f.trap}
                <input tabIndex={-1} autoComplete="off" value={trap} onChange={(ev) => setTrap(ev.target.value)} name="web" />
              </label>
            </div>

            {error && (
              <p ref={errorRef} tabIndex={-1} role="alert" className="rounded-md bg-error-fondo px-3 py-2 text-[15px] font-bold text-error-texto">
                {error}
              </p>
            )}

            <button type="submit" disabled={state === "sending"} className="btn-primary min-h-12 self-start px-6 text-[17px] disabled:opacity-60">
              {state === "sending" ? f.sending : f.send}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
