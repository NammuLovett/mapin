import { ceutaLocalToIso } from "./time";

/**
 * Entrada automática: lo que manda un formulario externo, un webhook o un script, con los nombres
 * de campo que cada uno quiera (en español o en inglés). Se traduce a una propuesta del formulario público.
 * Ser tolerante es la idea: la gente no va a rellenar las cosas como queremos.
 */

export interface IntakeItem {
  kind: "event" | "fixed";
  name: string;
  startsAt: string | null;
  endsAt: string | null;
  venue: string | null;
  hours: string | null;
  summary: string | null;
  description: string | null;
  location: { lat: number; lng: number } | null;
  sourceUrl: string | null;
  contactName: string | null;
  contact: string | null;
}

export const MAX_INTAKE_ITEMS = 50;

/** Para cada campo, los nombres que se aceptan (sin tildes, minúsculas, sin espacios ni guiones). */
const ALIASES: Record<string, string[]> = {
  kind: ["kind", "tipo", "type", "clase"],
  name: ["name", "nombre", "titulo", "title", "evento", "event", "sitio", "place", "asunto"],
  startsAt: ["startsat", "start", "starts", "inicio", "empieza", "fechainicio", "desde", "fecha", "date", "dia", "when", "cuando"],
  startTime: ["hora", "horainicio", "time", "starttime"],
  endsAt: ["endsat", "end", "ends", "fin", "termina", "fechafin", "hasta"],
  endTime: ["horafin", "endtime"],
  venue: ["venue", "lugar", "donde", "where", "ubicacion", "direccion", "address", "location"],
  hours: ["hours", "horario", "schedule"],
  summary: ["summary", "resumen", "subtitulo", "entradilla"],
  description: ["description", "descripcion", "detalles", "details", "texto", "text", "info", "informacion", "mensaje", "message", "body"],
  lat: ["lat", "latitud", "latitude"],
  lng: ["lng", "lon", "long", "longitud", "longitude"],
  sourceUrl: ["sourceurl", "url", "enlace", "link", "web", "fuente", "source", "cartel", "instagram", "facebook"],
  contactName: ["contactname", "organizador", "organizer", "organiza", "entidad", "asociacion", "tunombre", "contacto_nombre", "nombrecontacto"],
  contact: ["contact", "contacto", "email", "correo", "mail", "telefono", "phone", "tel", "whatsapp"],
};

const norm = (k: string) =>
  k
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[\s_\-.]+/g, "");

const LOOKUP = new Map<string, string>();
for (const [field, names] of Object.entries(ALIASES)) for (const n of names) LOOKUP.set(norm(n), field);

const text = (v: unknown, max: number): string | null => {
  if (v === null || v === undefined) return null;
  const s = (Array.isArray(v) ? v.join(", ") : String(v)).trim();
  return s ? s.slice(0, max) : null;
};

const pad = (n: string) => n.padStart(2, "0");

/**
 * Fecha y hora en casi cualquier forma habitual → ISO. Sin zona, hora de Ceuta.
 * «2027-01-05T19:00:00+01:00», «2027-01-05 19:00», «05/01/2027 19:00», «5-1-2027», «2027-01-05».
 * Sin hora: `fallbackTime` (00:00 al empezar, 23:59 al terminar).
 */
export function parseWhen(raw: unknown, time: unknown, fallbackTime: string): string | null {
  const v = text(raw, 60);
  if (!v) return null;
  if (/\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/i.test(v)) {
    const t = Date.parse(v);
    return Number.isNaN(t) ? null : new Date(t).toISOString();
  }
  let y: string, m: string, d: string;
  let rest: string;
  let mm = /^(\d{4})-(\d{1,2})-(\d{1,2})(.*)$/.exec(v);
  if (mm) [, y, m, d, rest] = mm;
  else if ((mm = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(.*)$/.exec(v))) [, d, m, y, rest] = mm;
  else return null;
  const hm = /(\d{1,2})[:.h](\d{2})/.exec(rest) ?? /(\d{1,2})[:.h](\d{2})/.exec(text(time, 10) ?? "");
  const hhmm = hm ? `${pad(hm[1])}:${hm[2]}` : fallbackTime;
  return ceutaLocalToIso(`${y}-${pad(m)}-${pad(d)}T${hhmm}`);
}

const KIND_WORDS: Record<string, "event" | "fixed"> = {
  event: "event", evento: "event", actividad: "event", concierto: "event", fiesta: "event",
  fixed: "fixed", sitio: "fixed", lugar: "fixed", place: "fixed", rincon: "fixed",
};

/** Un registro suelto → propuesta, o el motivo por el que no vale. */
export function normalizeIntake(raw: Record<string, unknown>): IntakeItem | { error: "name_required" } {
  const f: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    const field = LOOKUP.get(norm(k));
    if (field && f[field] === undefined && v !== "" && v !== null) f[field] = v;
  }
  // Coordenadas dentro de un objeto: {location: {lat, lng}} o {ubicacion: "35.88, -5.31"}.
  for (const key of ["location", "ubicacion", "coordenadas", "coords", "geo"]) {
    const v = raw[key];
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const o = v as Record<string, unknown>;
      f.lat ??= o.lat ?? o.latitude ?? o.latitud;
      f.lng ??= o.lng ?? o.lon ?? o.longitude ?? o.longitud;
    } else if (typeof v === "string" && /^\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*$/.test(v)) {
      const [a, b] = v.split(",").map(Number);
      f.lat ??= a;
      f.lng ??= b;
      if (f.venue === v) delete f.venue;
    }
  }
  if (f.venue && typeof f.venue === "object") delete f.venue;

  const name = text(f.name, 120);
  if (!name || name.length < 3) return { error: "name_required" };

  const startsAt = parseWhen(f.startsAt, f.startTime, "00:00");
  let endsAt = parseWhen(f.endsAt ?? (f.endTime ? f.startsAt : undefined), f.endTime, "23:59");
  // Solo fecha de inicio: hasta el final de ese día.
  if (startsAt && !endsAt && f.startsAt) endsAt = parseWhen(f.startsAt, null, "23:59");
  if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) endsAt = null;

  const kindWord = norm(String(f.kind ?? ""));
  const kind = KIND_WORDS[kindWord] ?? (startsAt ? "event" : f.kind ? "fixed" : "event");

  const lat = Number(f.lat);
  const lng = Number(f.lng);
  const hasPoint = f.lat !== undefined && f.lng !== undefined && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

  const url = text(f.sourceUrl, 300);
  return {
    kind,
    name,
    startsAt: kind === "event" ? startsAt : null,
    endsAt: kind === "event" ? endsAt : null,
    venue: text(f.venue, 120),
    hours: text(f.hours, 60),
    summary: text(f.summary, 160),
    description: text(f.description, 600),
    location: hasPoint ? { lat, lng } : null,
    sourceUrl: url && /^https?:\/\//i.test(url) ? url : null,
    contactName: text(f.contactName, 80),
    contact: text(f.contact, 120),
  };
}

/** El cuerpo de la petición (JSON suelto, lista, {items|sitios|eventos|data: […]}) → registros. */
export function intakeRecords(body: unknown): Record<string, unknown>[] {
  const lv = labelValue(body);
  if (lv) return [lv];
  if (Array.isArray(body)) return body.filter((x): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x));
  if (body && typeof body === "object") {
    const o = body as Record<string, unknown>;
    for (const k of ["items", "sitios", "eventos", "events", "data", "records", "propuestas"]) if (Array.isArray(o[k])) return intakeRecords(o[k]);
    if (o.data && typeof o.data === "object") return intakeRecords(o.data);
    // Formularios que mandan {fields: {...}} o {answers: {...}}.
    for (const k of ["fields", "answers", "respuestas", "campos"]) {
      const inner = labelValue(o[k]);
      if (inner) return [inner];
    }
    for (const k of ["fields", "answers", "respuestas", "campos"]) if (o[k] && typeof o[k] === "object" && !Array.isArray(o[k])) return [o[k] as Record<string, unknown>];
    return [o];
  }
  return [];
}

/** Formularios que mandan las respuestas como [{label: "Nombre", value: "…"}, …] (Tally y parecidos). */
function labelValue(v: unknown): Record<string, unknown> | null {
  if (!Array.isArray(v) || !v.length) return null;
  const out: Record<string, unknown> = {};
  for (const x of v) {
    if (!x || typeof x !== "object") return null;
    const o = x as Record<string, unknown>;
    const k = o.label ?? o.key ?? o.title ?? o.question;
    if (typeof k !== "string" || !("value" in o || "answer" in o)) return null;
    out[k] = o.value ?? o.answer;
  }
  return out;
}
