/**
 * Manda eventos a la bandeja «Propuestas» de la gestión por POST /api/propuestas. Nada sale en el mapa sin que lo acepte un editor.
 *
 *   npm run agenda:proponer -- eventos.json            manda los eventos
 *   npm run agenda:proponer -- eventos.json --probar   solo los comprueba
 *
 * Variables: MAPIN_INTAKE_URL (https://dominio-de-la-app) y MAPIN_INTAKE_KEY (clave creada en la gestión).
 * Procedimiento en docs/agenda/IMPORTAR.md.
 */
import { readFileSync } from "node:fs";
import { MAX_INTAKE_ITEMS } from "../src/lib/gestion/intake";
import { checkEvents, chunk } from "../src/lib/gestion/propose";

interface Answer {
  ok: boolean;
  demo?: boolean;
  accepted?: number;
  error?: string;
  errors?: { row: number; error: string }[];
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--probar");
  const file = args.find((a) => !a.startsWith("--"));
  if (!file) throw new Error("Falta el archivo: npm run agenda:proponer -- eventos.json");

  const { events, problems } = checkEvents(JSON.parse(readFileSync(file, "utf8")), new Date());
  for (const p of problems) console.error(`✗ ${p.name}: ${p.problem}`);
  // Todo o nada: si una fila está mal, se corrige antes de mandar ninguna.
  if (problems.length) throw new Error(`${problems.length} con problemas. No se ha mandado nada.`);
  console.log(`${events.length} eventos correctos.`);
  if (dryRun) return;

  const url = process.env.MAPIN_INTAKE_URL;
  const key = process.env.MAPIN_INTAKE_KEY;
  if (!url || !key) throw new Error("Faltan MAPIN_INTAKE_URL o MAPIN_INTAKE_KEY. No se ha mandado nada.");

  let accepted = 0;
  for (const batch of chunk(events, MAX_INTAKE_ITEMS)) {
    const res = await fetch(new URL("/api/propuestas", url), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ items: batch }),
    });
    const out = (await res.json().catch(() => null)) as Answer | null;
    if (!res.ok || !out?.ok) {
      throw new Error(`La app ha contestado ${res.status} (${out?.error ?? "sin motivo"}). Aceptados hasta ahora: ${accepted}.`);
    }
    if (out.demo) throw new Error("La app está en modo demo: no ha guardado nada. Usa el camino del PR.");
    accepted += out.accepted ?? 0;
    for (const e of out.errors ?? []) console.log(`- ${batch[e.row - 1]?.name}: ${e.error === "duplicate" ? "ya estaba" : e.error}`);
  }
  console.log(`${accepted} en la bandeja de propuestas.`);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
