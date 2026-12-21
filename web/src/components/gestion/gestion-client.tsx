"use client";

import dynamic from "next/dynamic";
import type { Catalog } from "@/lib/types";

// La gestión depende de la sesión, del rol y de la fecha de hoy: se pinta solo en el navegador.
const GestionScreen = dynamic(() => import("./gestion-screen").then((m) => m.GestionScreen), {
  ssr: false,
  loading: () => <div className="min-h-dvh bg-menta/50" />,
});

export function GestionClient({ catalog }: { catalog: Catalog }) {
  return <GestionScreen catalog={catalog} />;
}
