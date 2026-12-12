import { Suspense } from "react";
import { MapScreen } from "@/components/map-screen";
import { getCatalog } from "@/lib/catalog";
import { getWeather } from "@/lib/get-weather";

export const metadata = { title: "Mapa" };

export default async function MapaPage() {
  const catalog = await getCatalog("ceuta");
  const weather = await getWeather(catalog.city.aemetMunicipio);
  return (
    <Suspense fallback={<div className="p-6 font-hand text-xl">Cargando el mapa…</div>}>
      <MapScreen weather={weather} />
    </Suspense>
  );
}
