import type { PlaceKind, PlaceStatus, Source } from "@/lib/types";
import { slugify, validatePlace, type GestionError } from "./data";
import { blankPlace } from "./blank";
import { toCsv } from "./stats";
import type { GestionPlace } from "./types";

/**
 * Exportar e importar sitios y eventos en bloque.
 *
 * JSON (recomendado para trabajar con IA): {"formato": "mapin-sitios", "version": 1, "sitios": [ … ]}
 * con cada sitio en la misma forma que el tipo Place. Al importar vale también una lista suelta [ … ],
 * y cada sitio puede traer solo los campos que cambian (más el slug). Las claves que empiezan por «_» se ignoran.
 *
 * CSV (para Excel): una fila por sitio y las columnas de CSV_COLUMNS. Categorías separadas por «|»;
 * fuentes como «Nombre | https://…» separadas por «;».
 */

export const FORMAT = "mapin-sitios";
export const FORMAT_VERSION = 1;
export const MAX_ROWS = 500;

/** Campos que se pueden importar (los demás se ignoran). */
const EDITABLE = [
  "slug", "kind", "status", "name", "neighborhood", "categories", "location", "summary", "description", "tip", "indoor",
  "bestWithWind", "checkInRadius", "startsAt", "endsAt", "venue", "hours", "howTo", "more", "sources",
] as const;
type Editable = (typeof EDITABLE)[number];
export type ImportItem = Partial<Pick<GestionPlace, Editable>>;

const KINDS: PlaceKind[] = ["fixed", "community", "event", "custom", "shop"];
const STATUSES: PlaceStatus[] = ["published", "pending", "review", "stale", "archived"];

const CSV_COLUMNS = [
  "slug", "kind", "status", "name", "neighborhood", "categories", "lat", "lng", "summary", "description", "more", "howTo",
  "tip", "tipAuthor", "startsAt", "endsAt", "venue", "hours", "checkInRadius", "indoor", "bestWithWind", "sources",
] as const;

function pickEditable(p: GestionPlace): ImportItem {
  const out: Record<string, unknown> = {};
  for (const k of EDITABLE) out[k] = p[k];
  return out as ImportItem;
}

export function exportJson(city: string, places: GestionPlace[], now = new Date()): string {
  return JSON.stringify({ formato: FORMAT, version: FORMAT_VERSION, ciudad: city, exportado: now.toISOString(), sitios: places.map(pickEditable) }, null, 2);
}

const sourcesToText = (s: Source[]) => s.map((x) => `${x.label} | ${x.url}`).join(" ; ");

export function exportCsv(places: GestionPlace[]): string {
  return toCsv(
    [...CSV_COLUMNS],
    places.map((p) => [
      p.slug, p.kind, p.status, p.name, p.neighborhood ?? "", p.categories.join("|"),
      p.location ? String(p.location.lat) : "", p.location ? String(p.location.lng) : "",
      p.summary, p.description, p.more ?? "", p.howTo ?? "", p.tip?.text ?? "", p.tip?.author ?? "",
      p.startsAt ?? "", p.endsAt ?? "", p.venue ?? "", p.hours ?? "", String(p.checkInRadius), p.indoor ? "si" : "no",
      p.bestWithWind ?? "", sourcesToText(p.sources),
    ]),
    "",
  );
}

/** Plantilla con un ejemplo y la explicación de cada campo (en «_ayuda»), lista para dársela a una IA. */
export function templateJson(city: string, help: Record<string, string>): string {
  const example: ImportItem = {
    ...pickEditable({
      ...blankPlace("event"),
      slug: "concierto-ejemplo-2027",
      name: "Concierto de ejemplo",
      location: { lat: 35.8885, lng: -5.316 },
      summary: "Una frase para la lista y el mapa.",
      startsAt: "2027-02-01T18:00:00.000Z",
      endsAt: "2027-02-01T20:00:00.000Z",
      venue: "Plaza de los Reyes",
      hours: "19:00 a 21:00",
      sources: [{ label: "Web del organizador", url: "https://ejemplo.org/concierto" }],
    }),
  };
  return JSON.stringify({ formato: FORMAT, version: FORMAT_VERSION, ciudad: city, _ayuda: help, sitios: [example] }, null, 2);
}

export function templateCsv(): string {
  return toCsv(
    [...CSV_COLUMNS],
    [["concierto-ejemplo-2027", "event", "pending", "Concierto de ejemplo", "centro", "evento", "35.8885", "-5.316", "Una frase para la lista y el mapa.", "", "", "", "", "", "2027-02-01T19:00:00+01:00", "2027-02-01T21:00:00+01:00", "Plaza de los Reyes", "19:00 a 21:00", "80", "no", "", "Web del organizador | https://ejemplo.org/concierto"]],
    "",
  );
}

// ---------------------------------------------------------------------------
// Leer un archivo
// ---------------------------------------------------------------------------
export type ParseError = "unreadable" | "empty_file" | "too_many_rows" | "bad_format";

/** CSV con «;» o «,», comillas dobles y saltos de línea dentro de las comillas. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "");
  const firstLine = src.slice(0, src.search(/\r?\n|$/));
  const sep = (firstLine.match(/;/g)?.length ?? 0) >= (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

const num = (v: string) => {
  const n = Number(v.trim().replace(",", "."));
  return v.trim() && Number.isFinite(n) ? n : null;
};

/** Una fila de CSV → sitio parcial. Celda vacía = no cambia (salvo en un sitio nuevo). */
function csvRowToItem(header: string[], row: string[]): ImportItem {
  const get = (k: string) => {
    const i = header.indexOf(k);
    return i >= 0 ? (row[i] ?? "").trim() : "";
  };
  const has = (k: string) => header.includes(k) && get(k) !== "";
  const it: Record<string, unknown> = {};
  for (const k of ["slug", "name", "summary", "description", "more", "howTo", "venue", "hours", "neighborhood", "startsAt", "endsAt", "bestWithWind"])
    if (has(k)) it[k] = get(k);
  if (has("kind")) it.kind = get("kind");
  if (has("status")) it.status = get("status");
  if (has("categories")) it.categories = get("categories").split("|").map((s) => s.trim()).filter(Boolean);
  if (has("lat") && has("lng") && num(get("lat")) !== null && num(get("lng")) !== null) it.location = { lat: num(get("lat")), lng: num(get("lng")) };
  if (has("checkInRadius") && num(get("checkInRadius")) !== null) it.checkInRadius = num(get("checkInRadius"));
  if (has("indoor")) it.indoor = /^(si|sí|true|1|yes)$/i.test(get("indoor"));
  if (has("tip")) it.tip = { text: get("tip"), author: get("tipAuthor") };
  if (has("sources"))
    it.sources = get("sources")
      .split(";")
      .map((s) => s.split("|").map((x) => x.trim()))
      .filter((p) => p.some(Boolean))
      .map((p) => (p.length > 1 ? { label: p[0], url: p[1] } : { label: hostOf(p[0]), url: p[0] }));
  return it as ImportItem;
}

const hostOf = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
};

function cleanItem(raw: unknown): ImportItem {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) if (!k.startsWith("_") && (EDITABLE as readonly string[]).includes(k)) out[k] = v;
  return out as ImportItem;
}

export function parseImport(text: string, fileName: string): { items: ImportItem[] } | { error: ParseError } {
  const t = text.trim();
  if (!t) return { error: "empty_file" };
  let items: ImportItem[];
  if (/\.json$/i.test(fileName) || t.startsWith("{") || t.startsWith("[")) {
    let data: unknown;
    try {
      data = JSON.parse(t);
    } catch {
      return { error: "unreadable" };
    }
    const list = Array.isArray(data) ? data : (data as { sitios?: unknown; places?: unknown })?.sitios ?? (data as { places?: unknown })?.places;
    if (!Array.isArray(list)) return { error: "bad_format" };
    items = list.map(cleanItem);
  } else {
    const rows = parseCsv(t);
    if (rows.length < 2) return { error: "empty_file" };
    const header = rows[0].map((h) => h.trim().replace(/^\uFEFF/, ""));
    if (!header.includes("slug") && !header.includes("name")) return { error: "bad_format" };
    items = rows.slice(1).map((r) => csvRowToItem(header, r));
  }
  if (!items.length) return { error: "empty_file" };
  if (items.length > MAX_ROWS) return { error: "too_many_rows" };
  return { items };
}

// ---------------------------------------------------------------------------
// Qué va a pasar con cada fila
// ---------------------------------------------------------------------------
export type RowError = GestionError | "bad_kind" | "bad_status" | "duplicate";

export interface PlanRow {
  n: number;
  slug: string;
  name: string;
  action: "new" | "update" | "same" | "error";
  /** Campos que cambian. */
  fields: string[];
  error?: RowError;
  /** Lo que se manda: solo slug + campos que cambian (en uno nuevo, todo). */
  item: ImportItem;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export function planImport(items: ImportItem[], existing: GestionPlace[], center: [number, number]): PlanRow[] {
  const bySlug = new Map(existing.map((p) => [p.slug, p]));
  const seen = new Set<string>();
  return items.map((raw, i) => {
    const slug = raw.slug ? String(raw.slug) : raw.name ? slugify(String(raw.name)) : "";
    const current = bySlug.get(slug);
    const row = { n: i + 1, slug, name: String(raw.name ?? current?.name ?? slug) };
    const fail = (error: RowError): PlanRow => ({ ...row, action: "error", fields: [], error, item: {} });
    if (seen.has(slug)) return fail("duplicate");
    seen.add(slug);
    if (raw.kind && !KINDS.includes(raw.kind)) return fail("bad_kind");
    if (raw.status && !STATUSES.includes(raw.status)) return fail("bad_status");
    const merged: GestionPlace = { ...(current ?? blankPlace(raw.kind ?? "fixed")), ...raw, slug } as GestionPlace;
    if (current && raw.kind && raw.kind !== current.kind) merged.kind = current.kind; // el tipo no cambia
    const bad = validatePlace(merged, center);
    if (bad) return fail(bad);
    if (!current) return { ...row, name: merged.name, action: "new", fields: Object.keys(raw).filter((k) => k !== "slug"), item: { ...raw, slug } };
    const fields = (Object.keys(raw) as Editable[]).filter((k) => k !== "slug" && k !== "kind" && !same(raw[k], current[k]));
    const item: Record<string, unknown> = { slug };
    for (const k of fields) item[k] = raw[k];
    return { ...row, action: fields.length ? "update" : "same", fields, item: item as ImportItem };
  });
}
