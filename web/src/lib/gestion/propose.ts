import { intakeRecords, normalizeIntake, type IntakeItem } from "./intake";

/** Lotes de como mucho `size` elementos. */
export function chunk<T>(list: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

/**
 * Eventos del repaso de la agenda, antes de mandarlos a «Propuestas». La API es tolerante con lo que llega de fuera;
 * aquí somos nosotros quienes los escribimos, así que se exige lo que pide docs/agenda/IMPORTAR.md.
 */
export function checkEvents(body: unknown, now: Date): { events: IntakeItem[]; problems: { name: string; problem: string }[] } {
  const events: IntakeItem[] = [];
  const problems: { name: string; problem: string }[] = [];
  intakeRecords(body).forEach((raw, i) => {
    const n = normalizeIntake(raw);
    if ("error" in n) {
      problems.push({ name: `fila ${i + 1}`, problem: "sin nombre" });
      return;
    }
    const problem =
      n.kind !== "event" ? "no es un evento"
      : !n.startsAt || !n.endsAt ? "fechas ilegibles o el final no va después del inicio"
      : Date.parse(n.endsAt) < now.getTime() ? "ya ha terminado"
      : !n.location ? "sin coordenadas"
      : !n.sourceUrl ? "sin enlace a la fuente"
      : null;
    if (problem) problems.push({ name: n.name, problem });
    else events.push(n);
  });
  return { events, problems };
}
