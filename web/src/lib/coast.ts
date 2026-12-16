/**
 * Predicción marítima costera de AEMET OpenData (`prediccion/maritima/costera/costa/{costa}`):
 * estado de la mar y mar de fondo frente a Ceuta. Ceuta está en la costa 42, «Andalucía occidental
 * y Ceuta» (XML FQXX42MM), subzona «De Punta Carnero a Punta Chullera (área de Algeciras-Ceuta)».
 * El texto de AEMET se enseña tal cual (no se reinterpreta) y siempre con «Fuente: AEMET».
 */

export const CEUTA_AEMET_COAST = "42";

/** Escala de Douglas tal y como la escribe AEMET, de menos a más. */
export const DOUGLAS = ["calma", "rizada", "marejadilla", "marejada", "fuerte marejada", "gruesa", "muy gruesa", "arbolada", "montañosa", "enorme"] as const;
export type Douglas = (typeof DOUGLAS)[number];

export interface CoastNow {
  /** Nombre de la subzona de AEMET. */
  zone: string;
  /** Texto completo de AEMET para la subzona. */
  text: string;
  /** El estado de la mar más alto que cita el texto («marejadilla»). */
  seaState: Douglas | null;
  /** Mar de fondo en metros, si AEMET lo da. */
  swell: { min: number; max: number } | null;
  /**
   * Mar de fondo en la subzona vecina del Estrecho, «De Punta Camarinal a Punta Carnero» (Tarifa),
   * por donde entra el mar de fondo del Atlántico. La subzona de Ceuta a menudo no lo cita.
   */
  swellWest?: { min: number; max: number } | null;
  source: "AEMET";
}

const norm = (s: string) => s.toLowerCase();

/** El término de Douglas más alto que aparece (busca primero los compuestos: «fuerte marejada» antes que «marejada»). */
export function seaStateOf(text: string): Douglas | null {
  const t = norm(text);
  let found: Douglas | null = null;
  for (const term of DOUGLAS) {
    const re = new RegExp(`(^|[^a-záéíóúñ])${term}([^a-záéíóúñ]|$)`);
    if (re.test(t)) found = term;
  }
  return found;
}

/** «Mar de fondo del W de 1 a 2 metros» → { min: 1, max: 2 }. */
export function swellOf(text: string): { min: number; max: number } | null {
  const m = norm(text).match(/mar de fondo[^.]*?(\d+(?:[.,]\d+)?)(?:\s*(?:a|-|o)\s*(\d+(?:[.,]\d+)?))?\s*m/);
  if (!m) return null;
  const n = (x: string) => Number(x.replace(",", "."));
  const min = n(m[1]);
  return { min, max: m[2] ? n(m[2]) : min };
}

type Node = { nombre?: unknown; texto?: unknown; [k: string]: unknown };

/**
 * Busca en la respuesta (sea cual sea su forma exacta) el texto de la subzona de Ceuta.
 * Hay varios nodos que citan Ceuta (p. ej. «Avisos para Andalucía Occidental y Ceuta»): se descartan
 * los avisos y se prefiere la subzona del área de Algeciras-Ceuta.
 */
function findCeuta(json: unknown): { zone: string; text: string } | null {
  const hits: { zone: string; text: string }[] = [];
  const walk = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    const o = node as Node;
    if (typeof o.nombre === "string" && /ceuta/i.test(o.nombre) && !/aviso/i.test(o.nombre) && typeof o.texto === "string" && o.texto.trim()) {
      hits.push({ zone: o.nombre, text: o.texto.trim() });
    }
    Object.values(o).forEach(walk);
  };
  walk(json);
  const score = (h: { zone: string; text: string }) =>
    (/algeciras/i.test(h.zone) ? 2 : 0) + (seaStateOf(h.text) || swellOf(h.text) ? 1 : 0);
  return hits.sort((x, y) => score(y) - score(x))[0] ?? null;
}

/** Texto de la subzona «De Punta Camarinal a Punta Carnero» (Tarifa), si viene. */
function findWest(json: unknown): string | null {
  let found: string | null = null;
  const walk = (node: unknown) => {
    if (found) return;
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    const o = node as Node;
    if (typeof o.nombre === "string" && /camarinal a punta carnero/i.test(o.nombre) && typeof o.texto === "string") {
      found = o.texto;
      return;
    }
    Object.values(o).forEach(walk);
  };
  walk(json);
  return found;
}

export function parseAemetCoast(json: unknown): CoastNow | null {
  const hit = findCeuta(json);
  if (!hit) return null;
  const west = findWest(json);
  return {
    ...hit,
    seaState: seaStateOf(hit.text),
    swell: swellOf(hit.text),
    swellWest: west ? swellOf(west) : null,
    source: "AEMET",
  };
}

/** ¿El estado de la mar llega a «fuerte marejada» o más? */
export function roughCoast(c: CoastNow | null): boolean {
  return !!c?.seaState && DOUGLAS.indexOf(c.seaState) >= DOUGLAS.indexOf("fuerte marejada");
}

export async function fetchAemetCoast(costa: string, apiKey: string): Promise<CoastNow | null> {
  const meta = await fetch(`https://opendata.aemet.es/opendata/api/prediccion/maritima/costera/costa/${costa}`, {
    headers: { api_key: apiKey },
  });
  if (!meta.ok) return null;
  const { datos } = (await meta.json()) as { datos?: string };
  if (!datos) return null;
  const res = await fetch(datos);
  if (!res.ok) return null;
  const text = new TextDecoder("iso-8859-15").decode(await res.arrayBuffer());
  return parseAemetCoast(JSON.parse(text));
}
