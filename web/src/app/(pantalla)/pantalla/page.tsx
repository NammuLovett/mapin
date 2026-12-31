import { Suspense } from "react";
import { NowScreen, type ScreenLangMode } from "@/components/now-screen";
import { parseScreenExample } from "@/lib/now-demo";
import { getCatalog } from "@/lib/catalog";
import { getCoast, getSea } from "@/lib/get-sea";
import { getWeather } from "@/lib/get-weather";

const mode = (v: string | string[] | undefined): ScreenLangMode => (v === "es" || v === "en" ? v : "alterna");

/**
 * /pantalla alterna español e inglés; ?idioma=es o ?idioma=en lo fija.
 * ?ejemplo=lluvia o ?ejemplo=temporal enseña datos de ejemplo (rotulados) para las reuniones.
 */
async function ScreenContent({ searchParams }: { searchParams: PageProps<"/pantalla">["searchParams"] }) {
  const sp = await searchParams;
  const catalog = await getCatalog("ceuta");
  const example = parseScreenExample(sp.ejemplo);
  const [weather, sea, coast] = example ? [null, null, null] : await Promise.all([getWeather(catalog.city.aemetMunicipio), getSea(), getCoast()]);
  return <NowScreen catalog={catalog} weather={weather} sea={sea} coast={coast} mode={mode(sp.idioma)} example={example} />;
}

export default function PantallaPage(props: PageProps<"/pantalla">) {
  return (
    <Suspense fallback={<main className="h-dvh bg-white" />}>
      <ScreenContent searchParams={props.searchParams} />
    </Suspense>
  );
}
