import { GestionClient } from "@/components/gestion/gestion-client";
import { getCatalog } from "@/lib/catalog";

export default async function GestionPage() {
  // Solo para el modo demo: con Supabase, la gestión lee los sitios (también borradores) con su rol.
  const catalog = await getCatalog("ceuta");
  return <GestionClient catalog={catalog} />;
}
