"use client";

import { useState } from "react";
import { useAppText } from "@/i18n/app";
import { formatDistance } from "@/lib/geo";
import type { Place } from "@/lib/types";
import { canRevisit, visitedToday } from "@/lib/visits";
import { usePassport } from "./passport-provider";

export function getPosition(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("sin geolocalización"));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      reject,
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  });
}

/** "¡Estoy aquí!": check-in por GPS (o por honor en costumbres). El QR ya no sella (solo GPS). */
export function CheckInButton({ place, label }: { place: Place; label?: string }) {
  const { checkIn, visited, visits } = usePassport();
  const t = useAppText();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [hint, setHint] = useState<"far" | "denied" | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const stamped = visited.has(place.slug);
  const chip = (
    <p className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-rosa-claro px-4 font-bold text-rosa-texto">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </svg>
      {t.checkIn.stamped}
    </p>
  );
  // Sitio ya sellado sin contador (costumbres, eventos): solo la marca de sellado.
  if (stamped && !canRevisit(place)) return chip;

  async function onClick() {
    setBusy(true);
    setMsg(null);
    setHint(null);
    setOk(null);
    try {
      if (place.kind === "custom") {
        const r = await checkIn({ place: place.slug, method: "honor" });
        if (!r.ok) setMsg(r.reason === "error" ? t.checkIn.failed : t.rejection[r.reason]);
        return;
      }
      const position = await getPosition().catch(() => null);
      if (!position) {
        setMsg(`${t.rejection.no_position} ${t.checkIn.denied}`);
        setHint("denied");
        return;
      }
      const r = await checkIn({ place: place.slug, method: "gps", position });
      if (!r.ok) {
        const base = r.reason === "error" ? t.checkIn.failed : t.rejection[r.reason];
        setMsg(r.distance ? `${base} ${t.checkIn.youAreAt(formatDistance(r.distance))}` : base);
        if (r.reason === "too_far") setHint("far");
      } else if (r.alreadyHad) {
        setOk(r.visitAdded ? t.visits.added(r.visits) : t.visits.today);
      }
    } finally {
      setBusy(false);
    }
  }

  const today = stamped && visitedToday(visits, place.slug, new Date());
  return (
    <div className="flex flex-col gap-2">
      {stamped && chip}
      {stamped ? (
        today ? (
          !ok && <p className="text-center text-[14px] font-semibold text-gris">{t.visits.todayDone}</p>
        ) : (
          <>
            <button type="button" className="btn-outline" onClick={onClick} disabled={busy}>
              {busy ? t.checkIn.checking : t.visits.again}
            </button>
            <p className="text-center text-[14px] text-gris">{t.visits.rule}</p>
          </>
        )
      ) : (
        <button type="button" className="btn-primary" onClick={onClick} disabled={busy}>
          {busy ? t.checkIn.checking : place.kind === "custom" ? t.checkIn.done : (label ?? t.checkIn.here)}
        </button>
      )}
      {ok && (
        <p role="status" className="rounded-md bg-menta px-3 py-2.5 text-[14px] leading-snug font-semibold text-noche">
          {ok}
        </p>
      )}
      {msg && (
        <div role="status" className="flex gap-2 rounded-md bg-error-fondo px-3 py-2.5 text-[14px] leading-snug font-semibold text-error-texto">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" className="mt-px shrink-0">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5v5.5M12 16.5v.01" />
          </svg>
          <span>
            {msg}
            {hint === "far" && place.location && (
              <>
                {" "}
                <a
                  className="underline"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`https://www.openstreetmap.org/directions?to=${place.location.lat}%2C${place.location.lng}`}
                >
                  {t.checkIn.directions}
                </a>
              </>
            )}
          </span>
        </div>
      )}
    </div>
  );
}
