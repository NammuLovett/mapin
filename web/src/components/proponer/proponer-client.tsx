"use client";

import dynamic from "next/dynamic";

export type FormCity = { slug: string; name: string; center: [number, number]; zoom: number };

// El formulario usa la fecha de hoy y la sesión anónima: se pinta solo en el navegador.
const ProposeForm = dynamic(() => import("./propose-form").then((m) => m.ProposeForm), {
  ssr: false,
  loading: () => <div className="min-h-dvh" />,
});

export function ProponerClient({ city }: { city: FormCity }) {
  return <ProposeForm city={city} />;
}
