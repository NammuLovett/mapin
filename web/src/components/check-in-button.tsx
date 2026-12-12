"use client";

import { useState } from "react";
import { rejectionText } from "@/lib/checkin-rules";
import { formatDistance } from "@/lib/geo";
import type { Place } from "@/lib/types";
import { usePassport } from "./passport-provider";

function getPosition(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("sin geolocalización"));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      reject,
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  });
}

/** "¡Estoy aquí!": check-in por GPS (o por honor en costumbres). El QR va por /q/[slug]. */
export function CheckInButton({ place, label = "¡Estoy aquí!" }: { place: Place; label?: string }) {
  const { checkIn, visited } = usePassport();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (visited.has(place.slug)) {
    return (
      <p className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-rosa-claro px-4 font-bold text-rosa-texto">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
        Sellado
      </p>
    );
  }

  async function onClick() {
    setBusy(true);
    setMsg(null);
    try {
      if (place.kind === "custom") {
        const r = await checkIn({ place: place.slug, method: "honor" });
        if (!r.ok) setMsg(r.reason === "error" ? "Algo ha fallado. Prueba otra vez." : rejectionText[r.reason]);
        return;
      }
      const position = await getPosition().catch(() => null);
      if (!position) {
        setMsg(rejectionText.no_position);
        return;
      }
      const r = await checkIn({ place: place.slug, method: "gps", position });
      if (!r.ok) {
        const base = r.reason === "error" ? "Algo ha fallado. Prueba otra vez." : rejectionText[r.reason];
        setMsg(r.distance ? `${base} Estás a ${formatDistance(r.distance)}.` : base);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button type="button" className="btn-primary" onClick={onClick} disabled={busy}>
        {busy ? "Comprobando…" : place.kind === "custom" ? "¡Hecho!" : label}
      </button>
      {msg && (
        <p role="status" className="text-[15px] leading-snug font-semibold text-rosa-texto">
          {msg}
        </p>
      )}
    </div>
  );
}
