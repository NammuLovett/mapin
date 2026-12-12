"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { rejectionText } from "@/lib/checkin-rules";
import { usePassport } from "./passport-provider";

/**
 * Flujo QR → check-in → mapa. Al escanear el cartel se valida el token, se da el sello
 * (creando una sesión anónima si hace falta) y se abre el mapa con el lugar marcado.
 */
export function QrCheckIn({ slug }: { slug: string }) {
  const { catalog, checkIn, ready } = usePassport();
  const token = useSearchParams().get("t") ?? "";
  const router = useRouter();
  const started = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const place = catalog.places.find((p) => p.slug === slug);

  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    checkIn({ place: slug, method: "qr", token }).then((r) => {
      if (r.ok) router.replace(`/mapa?lugar=${encodeURIComponent(slug)}`);
      else setError(r.reason === "error" ? "Algo ha fallado. Prueba otra vez." : rejectionText[r.reason]);
    });
  }, [ready, slug, token, checkIn, router]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-3xl font-extrabold">
        MAP<span className="text-mint">!</span>N
      </p>
      <h1 className="text-2xl font-extrabold">{place?.name ?? "Sello"}</h1>
      {error ? (
        <>
          <p role="alert" className="font-semibold text-coral">
            {error}
          </p>
          <Link href="/mapa" className="btn-ghost">
            Ir al mapa
          </Link>
        </>
      ) : (
        <p className="font-hand text-2xl" role="status">
          Poniendo tu sello…
        </p>
      )}
    </main>
  );
}
