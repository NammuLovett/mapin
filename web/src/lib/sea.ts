/**
 * Estado del mar para «Ahora en Ceuta», sacado de la predicción de playas de AEMET OpenData
 * (`prediccion/especifica/playa/{código}`). Misma licencia que el tiempo: uso libre citando
 * «Fuente: AEMET». Solo describe la playa (oleaje, agua, UV): nunca dice nada de los barcos.
 */

/** Categorías de oleaje de AEMET: débil (hasta 0,5 m), moderado (0,5 a 1,5 m), fuerte (más de 1,5 m). */
export type SeaLevel = "debil" | "moderado" | "fuerte";

export interface SeaNow {
  /** Nombre de la playa tal y como lo da AEMET («La Ribera - El Chorrillo»). */
  beach: string;
  /** Oleaje por la mañana y por la tarde. */
  wavesAm: SeaLevel | null;
  wavesPm: SeaLevel | null;
  waterTemp: number | null;
  uvMax: number | null;
  source: "AEMET";
}

/** Playa de referencia de Ceuta en AEMET: La Ribera - El Chorrillo (bahía sur). */
export const CEUTA_AEMET_BEACH = "5100108";

export function seaLevel(text: unknown): SeaLevel | null {
  if (typeof text !== "string") return null;
  const t = text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  if (t.includes("fuerte")) return "fuerte";
  if (t.includes("moderad")) return "moderado";
  if (t.includes("debil") || t.includes("calma") || t.includes("flojo")) return "debil";
  return null;
}

/** El peor de los dos momentos del día: es lo que importa para decidir si ir a la playa. */
export function worstSea(sea: SeaNow | null): SeaLevel | null {
  if (!sea) return null;
  const order: SeaLevel[] = ["debil", "moderado", "fuerte"];
  const levels = [sea.wavesAm, sea.wavesPm].filter((x): x is SeaLevel => !!x);
  if (!levels.length) return null;
  return levels.reduce((a, b) => (order.indexOf(b) > order.indexOf(a) ? b : a));
}

type Desc = { descripcion1?: string; descripcion2?: string; valor1?: number | string };
type BeachDay = { oleaje?: Desc; tAgua?: Desc; uvMax?: Desc };

const num = (v: unknown) => (v === "" || v === null || v === undefined || Number.isNaN(Number(v)) ? null : Number(v));

/** Convierte la respuesta de AEMET en un SeaNow (primer día = hoy). Si no reconoce el formato, null. */
export function parseAemetBeach(json: unknown): SeaNow | null {
  const root = (json as { nombre?: string; prediccion?: { dia?: BeachDay[] } }[])?.[0];
  const day = root?.prediccion?.dia?.[0];
  if (!day) return null;
  const sea: SeaNow = {
    beach: root.nombre ?? "",
    wavesAm: seaLevel(day.oleaje?.descripcion1),
    wavesPm: seaLevel(day.oleaje?.descripcion2),
    waterTemp: num(day.tAgua?.valor1),
    uvMax: num(day.uvMax?.valor1),
    source: "AEMET",
  };
  return sea.wavesAm || sea.wavesPm || sea.waterTemp !== null ? sea : null;
}

/** Mismo baile en dos pasos que `fetchAemetDaily`: URL `datos` y luego los datos en ISO-8859-15. */
export async function fetchAemetBeach(code: string, apiKey: string): Promise<SeaNow | null> {
  const meta = await fetch(`https://opendata.aemet.es/opendata/api/prediccion/especifica/playa/${code}`, {
    headers: { api_key: apiKey },
  });
  if (!meta.ok) return null;
  const { datos } = (await meta.json()) as { datos?: string };
  if (!datos) return null;
  const res = await fetch(datos);
  if (!res.ok) return null;
  const text = new TextDecoder("iso-8859-15").decode(await res.arrayBuffer());
  return parseAemetBeach(JSON.parse(text));
}
