"use client";

import { useEffect, useState } from "react";
import { useAppLang, useAppText } from "@/i18n/app";
import { couponPayload, parseEuros, slotOf, type CouponKey } from "@/lib/coupon";
import { formatDistance } from "@/lib/geo";
import { campaignProgress, isCampaignLive, isPinFormat, nextShopAction } from "@/lib/shops";
import type { Campaign, Place, ShopUseKind } from "@/lib/types";
import { getPosition } from "./check-in-button";
import { usePassport } from "./passport-provider";

/** Reloj que avanza cada segundo, solo mientras el cupón está en pantalla. */
function useClock(on: boolean) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    if (!on) return;
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [on]);
  return now;
}

/** QR firmado del cupón: se rehace cada 10 s. El SVG lo genera la librería `qrcode` (MIT). */
function CouponQr({ place, now, alt }: { place: string; now: Date; alt: string }) {
  const { couponKey, reloadShopUses } = usePassport();
  const [key, setKey] = useState<CouponKey | null>(null);
  const [svg, setSvg] = useState<string | null>(null);
  const slot = slotOf(now);
  useEffect(() => {
    let alive = true;
    couponKey()
      .then((k) => alive && setKey(k))
      .catch((e) => console.error("[cupón]", e));
    return () => {
      alive = false;
    };
  }, [couponKey]);
  useEffect(() => {
    if (!key) return;
    let alive = true;
    (async () => {
      const [{ toString }, payload] = await Promise.all([import("qrcode"), couponPayload(key, place, slot)]);
      const out = await toString(payload, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#293241", light: "#ffffff" } });
      if (alive) setSvg(out);
    })();
    // Cada vez que cambia el QR se vuelve a mirar si la tienda ya lo ha escaneado.
    reloadShopUses();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, place, slot]);
  return (
    <div
      role="img"
      aria-label={alt}
      className="mx-auto aspect-square w-full max-w-[240px] rounded-md bg-white [&>svg]:size-full"
      dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
    />
  );
}

/**
 * Bloque de comercio en la ficha: ventaja tras sellar y compras.
 * Canje normal: la tienda escanea este QR desde su mini web (/tienda) y teclea el importe.
 * Respaldo: el personal teclea el importe y el PIN de la tienda en el móvil del cliente.
 */
export function ShopPerk({ place, compact = false }: { place: Place; compact?: boolean }) {
  const { checkIns, shopUses, confirmShopUse, demo } = usePassport();
  const t = useAppText().shop;
  const [lang] = useAppLang();
  const stamp = checkIns.find((c) => c.place === place.slug);
  const now = useClock(!!stamp);
  const [asking, setAsking] = useState<ShopUseKind | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [pin, setPin] = useState("");
  const [amount, setAmount] = useState("");

  if (place.kind !== "shop" || !place.shop) return null;
  const { perk, purchases, confirmed } = place.shop;
  if (!perk && !purchases) return null;

  const mine = shopUses.filter((u) => u.place === place.slug);
  const perkUse = mine.find((u) => u.kind === "perk");
  const action = stamp && now ? nextShopAction(place, shopUses, now) : null;
  const cents = parseEuros(amount);
  const fmt = (iso: string) =>
    new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "es-ES", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Europe/Madrid",
    }).format(new Date(iso));

  function close() {
    setAsking(null);
    setPin("");
    setAmount("");
  }

  async function confirm(kind: ShopUseKind) {
    if (cents === null) return;
    setBusy(true);
    setMsg(null);
    try {
      const position = await getPosition().catch(() => null);
      const r = await confirmShopUse({ place: place.slug, kind, position, pin, amountCents: cents });
      setPin("");
      if (!r.ok) {
        const base = t.rejection[r.reason];
        setMsg(
          r.reason === "wrong_pin" && r.left !== undefined
            ? `${base} ${t.pinLeft(r.left)}`
            : r.distance
              ? `${base} (${formatDistance(r.distance)})`
              : base,
        );
        // Con PIN incorrecto se queda abierto para reintentar; con otro error, se cierra.
        if (r.reason !== "wrong_pin") close();
        return;
      }
      close();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby={`ventaja-${place.slug}`} className="flex flex-col gap-3">
      <div className="rounded-xl border-2 border-dashed border-marca bg-white px-4 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id={`ventaja-${place.slug}`} className="text-[14px] font-bold text-marca-texto">
            {perk ? t.perkTitle : t.purchaseTitle}
          </h2>
          {!confirmed && (
            <span className="rounded-md bg-aviso/25 px-2 py-0.5 text-[12px] font-bold text-noche">{t.pending}</span>
          )}
        </div>
        {perk && <p className={`mt-1 font-black text-noche ${compact ? "text-[24px]" : "text-[30px]"} leading-tight`}>{perk.text}</p>}
        {perk?.conditions && <p className="mt-0.5 text-[14px] text-gris">{perk.conditions}</p>}

        {!stamp && <p className="mt-3 rounded-md bg-menta px-3 py-2 text-[14px] leading-snug text-noche">{perk ? t.locked : t.lockedPurchase}</p>}

        {stamp && action && now && (
          <div className="mt-3 flex flex-col gap-2">
            {action === "purchase" && <p className="text-[14px] leading-snug text-noche">{t.purchaseLead}</p>}
            <CouponQr place={place.slug} now={now} alt={t.qrAlt} />
            <p className="text-center font-black tabular-nums text-[22px] text-noche" aria-label={t.time}>
              {now.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Europe/Madrid" })}
            </p>
            <p className="text-[14px] leading-snug text-gris">{t.show}</p>

            {asking === action ? (
              <form
                className="flex flex-col gap-2 border-t border-gris-claro pt-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (isPinFormat(pin) && cents !== null) confirm(action);
                }}
              >
                <p className="rounded-md bg-aviso/25 px-3 py-2 text-[14px] font-semibold leading-snug text-noche">{t.confirm}</p>
                <label className="flex flex-col gap-1 text-[14px] font-bold text-noche">
                  {t.amountLabel}
                  <input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/[^0-9.,]/g, ""))}
                    className="min-h-12 rounded-md border-[1.5px] border-gris-claro px-3 text-[20px] font-bold text-noche focus:border-marca-boton focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[14px] font-bold text-noche">
                  {t.pinLabel}
                  <input
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    required
                    pattern="[0-9]{4,6}"
                    maxLength={6}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                    className="min-h-12 rounded-md border-[1.5px] border-gris-claro px-3 text-center text-[24px] font-black tracking-[0.4em] text-noche focus:border-marca-boton focus:outline-none"
                  />
                </label>
                {demo && <p className="text-[14px] text-gris">{t.demoPin}</p>}
                <div className="flex gap-2">
                  <button type="submit" className="btn-primary flex-1" disabled={busy || !isPinFormat(pin) || cents === null}>
                    {busy ? t.checking : action === "perk" ? t.yesPerk : t.yesPurchase}
                  </button>
                  <button type="button" className="btn-outline" disabled={busy} onClick={() => { close(); setMsg(null); }}>
                    {t.cancel}
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                className="min-h-11 text-[14px] font-bold text-marca-texto underline"
                onClick={() => {
                  setMsg(null);
                  setAsking(action);
                }}
              >
                {t.usePin}
              </button>
            )}
          </div>
        )}

        {perkUse && <p className="mt-3 text-[14px] font-bold text-marca-texto">{t.redeemed(fmt(perkUse.at))}</p>}
        {stamp && now && !action && purchases && mine.length > 0 && (
          <p className="mt-1 text-[14px] font-bold text-marca-texto">{t.purchasedToday}</p>
        )}
        {mine.length > 0 && <p className="mt-1 text-[14px] text-gris">{t.purchases(mine.length)}</p>}

        {msg && (
          <p role="status" className="mt-3 rounded-md bg-error-fondo px-3 py-2 text-[14px] font-semibold leading-snug text-error-texto">
            {msg}
          </p>
        )}
      </div>
      {!compact && <p className="text-[14px] text-gris">{t.merit}</p>}
      <CampaignsFor place={place} />
    </section>
  );
}

/** Campañas en marcha en las que cuenta este comercio (o todas, sin `place`). */
export function CampaignsFor({ place }: { place?: Place }) {
  const { catalog, shopUses } = usePassport();
  const t = useAppText().shop;
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const id = setTimeout(() => setNow(new Date()), 0);
    return () => clearTimeout(id);
  }, []);
  if (!now) return null;
  const live = (catalog.campaigns ?? []).filter(
    (c) =>
      isCampaignLive(c, now) &&
      (!place || c.rubros.length === 0 || place.categories.some((k) => c.rubros.includes(k))),
  );
  if (!live.length) return null;
  return (
    <ul className="flex flex-col gap-2">
      {live.map((c) => (
        <CampaignCard key={c.slug} campaign={c} progress={campaignProgress(c, catalog, shopUses)} t={t} />
      ))}
    </ul>
  );
}

function CampaignCard({
  campaign,
  progress,
  t,
}: {
  campaign: Campaign;
  progress: { done: number; total: number; complete: boolean };
  t: ReturnType<typeof useAppText>["shop"];
}) {
  return (
    <li className="rounded-xl bg-menta px-4 py-3">
      <p className="text-[12px] font-bold text-marca-texto">
        {t.campaign} · {campaign.organizer}
      </p>
      <p className="text-[17px] font-black text-noche">{campaign.name}</p>
      <p className="text-[14px] text-noche">{campaign.prize}</p>
      <div className="mt-2 flex items-center gap-2">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-white" aria-hidden="true">
          <div className="h-full rounded-full bg-marca" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
        </div>
        <span className="text-[14px] font-bold tabular-nums text-noche">
          {progress.complete ? t.campaignDone : t.campaignProgress(progress.done, progress.total)}
        </span>
      </div>
    </li>
  );
}
