"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAppLang, useAppText } from "@/i18n/app";
import { formatEuros, parseEuros } from "@/lib/coupon";
import { isDemo } from "@/lib/env";
import { createShopDesk, summarize, type DeskRejection, type DeskUse } from "@/lib/shop-desk";
import type { Place } from "@/lib/types";

/** Lee el token del fragmento (#t=…): no viaja al servidor ni queda en los registros. */
function useToken() {
  const [token, setToken] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    const read = () => setToken(new URLSearchParams(location.hash.slice(1)).get("t"));
    const first = setTimeout(read, 0);
    window.addEventListener("hashchange", read);
    return () => {
      clearTimeout(first);
      window.removeEventListener("hashchange", read);
    };
  }, []);
  return token;
}

/** Cámara trasera + jsQR (Apache-2.0). Llama a onRead con el texto del primer QR que vea. */
function Scanner({ onRead, onError }: { onRead: (text: string) => void; onError: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    let stream: MediaStream | null = null;
    let raf = 0;
    let alive = true;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    (async () => {
      try {
        const [{ default: jsQR }, s] = await Promise.all([
          import("jsqr"),
          navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false }),
        ]);
        stream = s;
        if (!alive || !video.current) return;
        video.current.srcObject = s;
        await video.current.play();
        const tick = () => {
          const v = video.current;
          if (!alive || !v || !ctx) return;
          if (v.readyState >= 2 && v.videoWidth) {
            canvas.width = v.videoWidth;
            canvas.height = v.videoHeight;
            ctx.drawImage(v, 0, 0);
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
            if (code?.data) {
              onRead(code.data);
              return;
            }
          }
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch (e) {
        console.error("[cámara]", e);
        if (alive) onError();
      }
    })();
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((tr) => tr.stop());
    };
  }, [onRead, onError]);
  return <video ref={video} muted playsInline className="aspect-square w-full rounded-xl bg-noche object-cover" />;
}

function AccessQr({ alt }: { alt: string }) {
  const [svg, setSvg] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    import("qrcode")
      .then(({ toString }) => toString(location.href, { type: "svg", margin: 1, color: { dark: "#293241", light: "#ffffff" } }))
      .then((out) => alive && setSvg(out));
    return () => {
      alive = false;
    };
  }, []);
  return (
    <div
      role="img"
      aria-label={alt}
      className="mx-auto aspect-square w-full max-w-[260px] bg-white [&>svg]:size-full"
      dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
    />
  );
}

export function ShopDeskScreen({ shops }: { shops: Place[] }) {
  const t = useAppText().desk;
  const [lang] = useAppLang();
  const token = useToken();
  const desk = useMemo(() => (token ? createShopDesk(token, shops) : null), [token, shops]);
  const [slug, setSlug] = useState<string | null | undefined>(undefined);
  const [uses, setUses] = useState<DeskUse[]>([]);
  const [scanning, setScanning] = useState(false);
  const [payload, setPayload] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: true; use: DeskUse } | { ok: false; reason: DeskRejection | "camera" } | null>(null);

  useEffect(() => {
    if (!desk) return;
    let alive = true;
    desk
      .place()
      .then(async (s) => {
        if (!alive) return;
        setSlug(s);
        if (s) setUses(await desk.history());
      })
      .catch((e) => {
        console.error("[tienda]", e);
        if (alive) setSlug(null);
      });
    return () => {
      alive = false;
    };
  }, [desk]);

  const onRead = useCallback((text: string) => {
    setScanning(false);
    setPayload(text);
    setResult(null);
  }, []);
  const onCameraError = useCallback(() => {
    setScanning(false);
    setResult({ ok: false, reason: "camera" });
  }, []);

  const shop = shops.find((p) => p.slug === slug);
  const cents = parseEuros(amount);
  const money = (c: number) => formatEuros(c, lang);
  const time = (iso: string) =>
    new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" }).format(new Date(iso));
  const dayLabel = (key: string) =>
    new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "es-ES", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${key}T12:00:00Z`));
  const monthLabel = (key: string) =>
    new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "es-ES", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${key}-15T12:00:00Z`));
  const { days, months } = summarize(uses);

  async function save() {
    if (!desk || !payload || cents === null) return;
    setBusy(true);
    try {
      const r = await desk.scan(payload, cents);
      setResult(r);
      if (r.ok) {
        setUses((u) => [r.use, ...u]);
        setPayload(null);
        setAmount("");
      } else if (r.reason !== "bad_amount") {
        setPayload(null);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 py-6">
      <header className="print:hidden">
        <p className="text-[14px] font-bold text-marca-texto">{t.title}</p>
        <h1 className="text-[30px] leading-tight font-black">{shop?.name ?? "Mapin"}</h1>
        {isDemo && slug && <p className="mt-1 text-[14px] text-gris">{t.demo}</p>}
      </header>

      {token === null && <p className="rounded-xl bg-white px-4 py-4 text-[17px]">{t.noToken}</p>}
      {token && slug === undefined && <p className="text-[17px] font-bold text-marca-texto">{t.loading}</p>}
      {token && slug === null && (
        <p role="alert" className="rounded-xl bg-error-fondo px-4 py-4 text-[17px] font-semibold text-error-texto">
          {t.rejection.bad_token}
        </p>
      )}

      {shop && (
        <>
          <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-[0_12px_40px_-24px_rgb(41_50_65/0.5)] print:hidden">
            {scanning ? (
              <>
                <p className="text-[17px] font-bold">{t.scanning}</p>
                <Scanner onRead={onRead} onError={onCameraError} />
                <button type="button" className="btn-outline" onClick={() => setScanning(false)}>
                  {t.stop}
                </button>
              </>
            ) : payload ? (
              <form
                className="flex flex-col gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  save();
                }}
              >
                <p className="rounded-md bg-menta px-3 py-2 text-[17px] font-bold">{t.read}</p>
                <label className="flex flex-col gap-1 text-[17px] font-bold">
                  {t.amountLabel}
                  <input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    required
                    autoFocus
                    value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/[^0-9.,]/g, ""))}
                    aria-describedby="importe-ayuda"
                    className="min-h-14 rounded-md border-[1.5px] border-gris-claro px-3 text-[28px] font-black focus:border-marca-boton focus:outline-none"
                  />
                  <span id="importe-ayuda" className="text-[14px] font-normal text-gris">
                    {t.amountHelp}
                  </span>
                </label>
                <div className="flex gap-2">
                  <button type="submit" className="btn-primary flex-1" disabled={busy || cents === null}>
                    {busy ? t.saving : t.save}
                  </button>
                  <button type="button" className="btn-outline" disabled={busy} onClick={() => { setPayload(null); setAmount(""); }}>
                    {t.stop}
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                className="btn-primary min-h-16 text-[19px]"
                onClick={() => {
                  setResult(null);
                  setScanning(true);
                }}
              >
                {result?.ok ? t.another : t.scan}
              </button>
            )}

            {result && (
              <p
                role="status"
                className={`rounded-md px-3 py-2.5 text-[17px] font-bold leading-snug ${result.ok ? "bg-menta text-marca-texto" : "bg-error-fondo text-error-texto"}`}
              >
                {result.ok
                  ? `${t.saved}: ${result.use.kind === "perk" ? t.perk : t.purchase} · ${time(result.use.at)} · ${money(result.use.amountCents)}`
                  : result.reason === "camera"
                    ? t.cameraError
                    : t.rejection[result.reason]}
              </p>
            )}
          </section>

          <section className="flex flex-col gap-2 print:hidden" aria-labelledby="hoy">
            <h2 id="hoy" className="text-[21px] font-black">{t.byDay}</h2>
            {days.length === 0 && <p className="text-[17px] text-gris">{t.empty}</p>}
            <ul className="flex flex-col gap-2">
              {days.slice(0, 14).map((d) => (
                <li key={d.key} className="rounded-xl bg-white px-4 py-3">
                  <details>
                    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                      <span className="font-bold first-letter:uppercase">{dayLabel(d.key)}</span>
                      <span className="text-right tabular-nums">
                        <strong>{money(d.totalCents)}</strong>
                        <span className="block text-[14px] text-gris">{t.count(d.count)}</span>
                      </span>
                    </summary>
                    <ul className="mt-2 flex flex-col border-t border-gris-claro pt-2 text-[15px]">
                      {uses
                        .filter((u) => summarize([u]).days[0].key === d.key)
                        .map((u) => (
                          <li key={u.at} className="flex justify-between py-1 tabular-nums">
                            <span>
                              {time(u.at)} · {u.kind === "perk" ? t.perk : t.purchase}
                            </span>
                            <span>{money(u.amountCents)}</span>
                          </li>
                        ))}
                    </ul>
                  </details>
                </li>
              ))}
            </ul>
          </section>

          <section className="flex flex-col gap-2 print:hidden" aria-labelledby="meses">
            <h2 id="meses" className="text-[21px] font-black">{t.byMonth}</h2>
            {months.length === 0 && <p className="text-[17px] text-gris">{t.empty}</p>}
            <ul className="flex flex-col gap-2">
              {months.map((m) => (
                <li key={m.key} className="flex items-center justify-between rounded-xl bg-white px-4 py-3">
                  <span className="font-bold first-letter:uppercase">{monthLabel(m.key)}</span>
                  <span className="text-right tabular-nums">
                    <strong>{money(m.totalCents)}</strong>
                    <span className="block text-[14px] text-gris">{t.count(m.count)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <details className="rounded-xl bg-white px-4 py-3 print:block print:bg-white">
            <summary className="flex min-h-11 cursor-pointer items-center font-bold text-marca-texto print:hidden">{t.accessTitle}</summary>
            <div className="flex flex-col gap-3 pt-2">
              <h2 className="hidden text-[28px] font-black print:block">
                {t.title} · {shop.name}
              </h2>
              <AccessQr alt={t.accessAlt} />
              <p className="text-[15px] text-gris">{t.accessLead}</p>
              <button type="button" className="btn-outline print:hidden" onClick={() => window.print()}>
                {t.print}
              </button>
            </div>
          </details>
        </>
      )}
    </main>
  );
}
