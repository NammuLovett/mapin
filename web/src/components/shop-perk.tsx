"use client";

import { useEffect, useState } from "react";
import { useAppLang, useAppText } from "@/i18n/app";
import { formatDistance } from "@/lib/geo";
import { campaignProgress, isCampaignLive, liveCode, nextShopAction } from "@/lib/shops";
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

/**
 * Bloque de comercio en la ficha: ventaja tras sellar (cupón con código vivo) y compras confirmadas por la tienda.
 * El personal pulsa el botón en el móvil del cliente; se comprueba que el cliente está en la tienda.
 */
export function ShopPerk({ place, compact = false }: { place: Place; compact?: boolean }) {
  const { checkIns, shopUses, confirmShopUse } = usePassport();
  const t = useAppText().shop;
  const [lang] = useAppLang();
  const stamp = checkIns.find((c) => c.place === place.slug);
  const now = useClock(!!stamp);
  const [asking, setAsking] = useState<ShopUseKind | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (place.kind !== "shop" || !place.shop) return null;
  const { perk, purchases, confirmed } = place.shop;
  if (!perk && !purchases) return null;

  const mine = shopUses.filter((u) => u.place === place.slug);
  const perkUse = mine.find((u) => u.kind === "perk");
  const action = stamp && now ? nextShopAction(place, shopUses, now) : null;
  const fmt = (iso: string) =>
    new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "es-ES", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Europe/Madrid",
    }).format(new Date(iso));

  async function confirm(kind: ShopUseKind) {
    setBusy(true);
    setMsg(null);
    try {
      const position = await getPosition().catch(() => null);
      const r = await confirmShopUse({ place: place.slug, kind, position });
      if (!r.ok) {
        const base = t.rejection[r.reason];
        setMsg(r.distance ? `${base} (${formatDistance(r.distance)})` : base);
      }
      setAsking(null);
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

        {stamp && action === "perk" && now && (
          <div className="mt-3 flex flex-col gap-2">
            <div className="flex items-stretch gap-2" aria-live="off">
              <div className="flex-1 rounded-md bg-noche px-3 py-2 text-white">
                <p className="text-[12px] font-semibold text-white/75">{t.code}</p>
                <p className="font-black tracking-[0.2em] tabular-nums text-[28px] leading-none">{liveCode(`${stamp.at}|${place.slug}`, now)}</p>
              </div>
              <div className="rounded-md bg-menta px-3 py-2 text-noche">
                <p className="text-[12px] font-semibold text-gris">{t.time}</p>
                <p className="font-black tabular-nums text-[28px] leading-none">
                  {now.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Europe/Madrid" })}
                </p>
              </div>
            </div>
            <p className="text-[14px] leading-snug text-gris">{t.show}</p>
          </div>
        )}

        {stamp && action === "purchase" && <p className="mt-3 text-[14px] leading-snug text-noche">{t.purchaseLead}</p>}

        {stamp && action && (
          <div className="mt-3 flex flex-col gap-2">
            {asking === action ? (
              <>
                <p role="status" className="rounded-md bg-aviso/25 px-3 py-2 text-[14px] font-semibold leading-snug text-noche">{t.confirm}</p>
                <div className="flex gap-2">
                  <button type="button" className="btn-primary flex-1" disabled={busy} onClick={() => confirm(action)}>
                    {busy ? t.checking : action === "perk" ? t.yesPerk : t.yesPurchase}
                  </button>
                  <button type="button" className="btn-outline" disabled={busy} onClick={() => setAsking(null)}>
                    {t.cancel}
                  </button>
                </div>
              </>
            ) : (
              <button type="button" className="btn-outline" onClick={() => setAsking(action)}>
                {action === "perk" ? t.staffPerk : t.staffPurchase}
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
