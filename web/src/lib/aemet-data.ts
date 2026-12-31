/** Metadatos de consulta, NO la hora de emisión de la predicción. */
export interface AemetStamp {
  fetchedAt?: string;
  forecastDay?: string;
}

export const aemetCache = {
  success: { stale: 0, revalidate: 3600, expire: 4500 },
  failure: { stale: 0, revalidate: 60, expire: 120 },
} as const;

export const MAX_AGE_MS = 75 * 60_000;
export const REFRESH_MS = 15 * 60_000;
export const RETRY_MS = 2 * 60_000;
const dayInCeuta = (date: Date) => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit",
}).format(date);

export function aemetDay(value: unknown): string | undefined {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : undefined;
}

export function finiteNumber(value: unknown): number | null {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Dos pasos de OpenData, con tiempo máximo por petición; la clave solo va al endpoint de metadatos. */
export async function fetchAemetJson(url: string, key: string): Promise<unknown> {
  const meta = await fetch(url, { headers: { api_key: key }, cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!meta.ok) return null;
  const { datos } = await meta.json() as { datos?: string };
  if (!datos) return null;
  const res = await fetch(datos, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!res.ok) return null;
  return JSON.parse(new TextDecoder("iso-8859-15").decode(await res.arrayBuffer()));
}

export type Feed<T> = { data: T | null; status: "fresh" | "stale" | "missing" | "demo" | "checking" };

/** No convierte una ausencia en un valor. Retiene solo la última respuesta real de esta sesión. */
export function resolveFeed<T extends AemetStamp>(current: T | null, previous: T | null, now: Date | null): Feed<T> {
  const data = current ?? previous;
  if (!data) return { data: null, status: "missing" };
  const time = Date.parse(data.fetchedAt ?? "");
  if (current && now === null && Number.isFinite(time)) return { data, status: "checking" };
  const stale = !current || !Number.isFinite(time) || (now !== null && (
    now.getTime() - time >= MAX_AGE_MS || time > now.getTime() + 60_000 ||
    dayInCeuta(now) !== (data.forecastDay ?? dayInCeuta(new Date(time)))
  ));
  return { data, status: stale ? "stale" : "fresh" };
}

export const usable = <T>(feed: Feed<T>): T | null =>
  feed.status === "fresh" || feed.status === "demo" ? feed.data : null;

export const needsRetry = (...feeds: Feed<unknown>[]): boolean => feeds.some(f => f.status === "missing" || f.status === "stale");
