"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAppText } from "@/i18n/app";
import type { CheckInRejection } from "@/lib/checkin-rules";
import { usePassport } from "./passport-provider";

/**
 * Flujo QR → check-in → mapa. Al escanear el cartel se valida el token, se da el sello
 * (creando una sesión anónima si hace falta) y se abre el mapa con el lugar marcado.
 */
export function QrCheckIn({ slug }: { slug: string }) {
  const { catalog, checkIn, ready } = usePassport();
  const t = useAppText();
  const token = useSearchParams().get("t") ?? "";
  const router = useRouter();
  const started = useRef(false);
  const [error, setError] = useState<CheckInRejection | "error" | null>(null);
  const place = catalog.places.find((p) => p.slug === slug);

  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    checkIn({ place: slug, method: "qr", token }).then((r) => {
      if (r.ok) router.replace(`/mapa?lugar=${encodeURIComponent(slug)}`);
      else setError(r.reason);
    });
  }, [ready, slug, token, checkIn, router]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="slab text-3xl text-noche">Mapin</p>
      <h1 className="slab text-[40px] text-noche">{place?.name ?? t.qr.stamp}</h1>
      {error ? (
        <>
          <p role="alert" className="text-[17px] font-semibold text-error-texto">
            {error === "error" ? t.checkIn.failed : t.rejection[error]}
          </p>
          <Link href="/mapa" className="btn-primary">
            {t.qr.goMap}
          </Link>
        </>
      ) : (
        <p className="text-2xl font-bold text-marca-texto" role="status">
          {t.qr.stamping}
        </p>
      )}
    </main>
  );
}
