/**
 * Widgets gratuitos de PORTUS (Puertos del Estado): mapas de oleaje y de nivel del mar del Estrecho.
 * Usarlos supone aceptar el aviso legal de PORTUS y su guía pide avisar del uso a webmaster@puertos.es
 * (https://portus.puertos.es/Portus/docs/widgets.pdf). Por eso van apagados hasta que Nammu lo haga
 * y ponga NEXT_PUBLIC_PORTUS_WIDGETS=1 en Vercel.
 */
export const portusEnabled = process.env.NEXT_PUBLIC_PORTUS_WIDGETS === "1";

export type PortusMap = "waves" | "sea-level";

/** Mapa de predicción centrado en Ceuta y el Estrecho. */
export function portusMapUrl(kind: PortusMap, lang: "es" | "en"): string {
  const q = new URLSearchParams({
    resourceId: kind === "waves" ? "oleaje-med" : "nivmar",
    var: kind === "waves" ? "WAVE" : "SEA_LEVEL",
    zoom: "9",
    lat: "35.93",
    lon: "-5.35",
    vec: kind === "waves" ? "true" : "false",
    locale: lang,
  });
  return `https://portus.puertos.es/#/predictionWidget?${q}`;
}
