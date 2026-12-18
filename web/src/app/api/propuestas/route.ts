import { isDemo, supabaseKey, supabaseUrl } from "@/lib/env";
import { MAX_INTAKE_ITEMS, intakeRecords, normalizeIntake, type IntakeItem } from "@/lib/gestion/intake";

/**
 * Entrada automática de propuestas: POST con una clave de la ciudad (se crea en la gestión, «Importar y exportar»).
 * Acepta JSON (un registro, una lista o {items: […]}), formularios (urlencoded o multipart) y webhooks
 * tipo [{label, value}]. Los nombres de campo pueden ir en español o en inglés: ver src/lib/gestion/intake.ts.
 * Todo cae en «Propuestas»; nada sale en el mapa sin que lo acepte un editor.
 */

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Mapin-Key",
};

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: CORS });

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

async function readBody(req: Request): Promise<unknown> {
  const type = req.headers.get("content-type") ?? "";
  if (type.includes("application/x-www-form-urlencoded") || type.includes("multipart/form-data")) {
    const form = await req.formData();
    const out: Record<string, string> = {};
    for (const [k, v] of form.entries()) if (typeof v === "string") out[k] = v;
    return out;
  }
  const text = await req.text();
  if (!text.trim()) return null;
  return JSON.parse(text);
}

export async function POST(req: Request) {
  const url = new URL(req.url);
  const key =
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ||
    req.headers.get("x-mapin-key")?.trim() ||
    url.searchParams.get("clave") ||
    url.searchParams.get("key") ||
    "";
  if (!key && !isDemo) return json({ ok: false, error: "bad_key" }, 401);

  let body: unknown;
  try {
    body = await readBody(req);
  } catch {
    return json({ ok: false, error: "unreadable" }, 400);
  }
  const records = intakeRecords(body);
  if (!records.length) return json({ ok: false, error: "empty" }, 400);
  if (records.length > MAX_INTAKE_ITEMS) return json({ ok: false, error: "too_many_rows", max: MAX_INTAKE_ITEMS }, 413);

  const items: IntakeItem[] = [];
  const rowOf: number[] = [];
  const errors: { row: number; error: string }[] = [];
  records.forEach((r, i) => {
    const n = normalizeIntake(r);
    if ("error" in n) errors.push({ row: i + 1, error: n.error });
    else {
      items.push(n);
      rowOf.push(i + 1);
    }
  });
  if (!items.length) return json({ ok: false, accepted: 0, errors }, 422);

  if (isDemo) {
    // Sin base de datos no se guarda nada: se devuelve lo que se habría propuesto, para probar la conexión.
    return json({ ok: true, demo: true, accepted: items.length, items, errors });
  }

  const res = await fetch(`${supabaseUrl}/rest/v1/rpc/intake_propose`, {
    method: "POST",
    headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_key: key, p_items: items }),
    cache: "no-store",
  });
  const out = await res.json().catch(() => null);
  if (!res.ok) {
    const code = String(out?.message ?? "unknown");
    const status = code === "bad_key" ? 401 : code === "rate_limited" ? 429 : code === "too_many_rows" ? 413 : 400;
    return json({ ok: false, error: ["bad_key", "rate_limited", "too_many_rows", "empty"].includes(code) ? code : "unknown" }, status);
  }
  const dbErrors = (out.errors as { row: number; error: string }[]).map((e) => ({ row: rowOf[e.row - 1], error: e.error }));
  return json({ ok: true, accepted: out.accepted, slugs: out.slugs, errors: [...errors, ...dbErrors].sort((a, b) => a.row - b.row) });
}
