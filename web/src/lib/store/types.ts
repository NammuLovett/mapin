import type { CheckInRejection, CheckInRequest } from "../checkin-rules";
import type { CheckIn, Visit } from "../types";

export type CheckInOutcome =
  | {
      ok: true;
      checkIn: CheckIn;
      alreadyHad: boolean;
      /** Se apuntó una visita nueva (primer sello o vuelta a un sitio ya sellado). */
      visitAdded: boolean;
      /** El sitio ya estaba sellado y hoy ya había una visita apuntada. */
      visitedToday: boolean;
      /** Visitas totales a este sitio (0 si el sitio no lleva contador). */
      visits: number;
    }
  | { ok: false; reason: CheckInRejection | "error"; distance?: number };

export interface Passport {
  checkIns: CheckIn[];
  visits: Visit[];
}

/** Dónde vive la cartilla del usuario: el navegador (demo) o Supabase. */
export interface PassportStore {
  load(): Promise<Passport>;
  checkIn(req: CheckInRequest): Promise<CheckInOutcome>;
}
