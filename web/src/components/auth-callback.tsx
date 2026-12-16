"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { es } from "@/i18n/es";
import { applyPendingConsent } from "@/lib/consent";
import { isDemo } from "@/lib/env";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

export function AuthCallback() {
  const params = useSearchParams();
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const raw = params.get("next") ?? "/mapa";
    const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/mapa"; // sin redirecciones abiertas
    if (isDemo) {
      router.replace(next);
      return;
    }
    (async () => {
      const sb = await getSupabaseBrowser();
      const code = params.get("code");
      if (code) {
        const { error } = await sb.auth.exchangeCodeForSession(code);
        // El cliente puede haber canjeado ya el código al arrancar: basta con que haya sesión.
        const { data } = await sb.auth.getSession();
        if (error && !data.session) {
          console.error("[auth] callback", error);
          setFailed(true);
          return;
        }
      }
      await applyPendingConsent().catch(() => undefined);
      router.replace(next);
    })();
  }, [params, router]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <p role="status" className="font-hand text-2xl">
        {failed ? es.auth.failed : es.auth.checking}
      </p>
    </main>
  );
}
