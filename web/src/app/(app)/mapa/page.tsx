import { Suspense } from "react";
import { MapScreen } from "@/components/map-screen";
import { getCatalog } from "@/lib/catalog";
import { getWeather } from "@/lib/get-weather";
import { AppT } from "@/i18n/app-t";

export const metadata = { title: "Mapa" };

export default async function MapaPage() {
  const catalog = await getCatalog("ceuta");
  const weather = await getWeather(catalog.city.aemetMunicipio);
  return (
    <Suspense fallback={<div className="p-6 text-xl font-bold text-marca-texto"><AppT s="map" k="loading" /></div>}>
      <MapScreen weather={weather} />
    </Suspense>
  );
}
