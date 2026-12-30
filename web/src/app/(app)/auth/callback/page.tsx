import { Suspense } from "react";
import { AuthCallback } from "@/components/auth-callback";

export const metadata = { title: "Entrando" };

/** Vuelta del enlace mágico o de la confirmación del correo. */
export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<p className="p-6 font-hand text-2xl">…</p>}>
      <AuthCallback />
    </Suspense>
  );
}
