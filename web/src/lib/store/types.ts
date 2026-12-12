import type { CheckInRejection, CheckInRequest } from "../checkin-rules";
import type { CheckIn } from "../types";

export type CheckInOutcome =
  | { ok: true; checkIn: CheckIn; alreadyHad: boolean }
  | { ok: false; reason: CheckInRejection | "error"; distance?: number };

/** Dónde vive la cartilla del usuario: el navegador (demo) o Supabase. */
export interface PassportStore {
  load(): Promise<CheckIn[]>;
  checkIn(req: CheckInRequest): Promise<CheckInOutcome>;
}
