import { Suspense } from "react";
import { MapScreen } from "@/components/map-screen";
import { getCatalog } from "@/lib/catalog";
import { getWeather } from "@/lib/get-weather";
import { getCoast, getSea } from "@/lib/get-sea";
import { AppT } from "@/i18n/app-t";

export const metadata = { title: "Mapa" };

const one = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : null);

// Los parámetros se leen en el servidor (no con useSearchParams) para que el panel salga en el HTML
// y no haya que esperar al JavaScript para ver la pantalla.
async function MapaContent({ searchParams }: { searchParams: PageProps<"/mapa">["searchParams"] }) {
  const sp = await searchParams;
  const catalog = await getCatalog("ceuta");
  const [weather, sea, coast] = await Promise.all([getWeather(catalog.city.aemetMunicipio), getSea(), getCoast()]);
  return <MapScreen weather={weather} sea={sea} coast={coast} initialPlace={one(sp.lugar)} initialHood={one(sp.barrio)} initialRoute={one(sp.ruta)} />;
}

export default function MapaPage(props: PageProps<"/mapa">) {
  return (
    <Suspense fallback={<div className="p-6 text-xl font-bold text-marca-texto"><AppT s="map" k="loading" /></div>}>
      <MapaContent searchParams={props.searchParams} />
    </Suspense>
  );
}
