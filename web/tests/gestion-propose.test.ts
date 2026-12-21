import { describe, expect, it } from "vitest";
import { checkEvents, chunk } from "@/lib/gestion/propose";

const now = new Date("2026-12-21T12:00:00+01:00");
const good = {
  name: "Concierto de prueba",
  startsAt: "2027-01-10T19:00:00+01:00",
  endsAt: "2027-01-10T23:59:00+01:00",
  location: { lat: 35.8885, lng: -5.316 },
  sourceUrl: "https://ejemplo.org/concierto",
};

describe("checkEvents", () => {
  it("un evento completo pasa", () => {
    const r = checkEvents([good], now);
    expect(r.problems).toEqual([]);
    expect(r.events[0]).toMatchObject({ kind: "event", name: good.name, startsAt: "2027-01-10T18:00:00.000Z" });
  });
  it("dice qué le falta a cada uno", () => {
    const r = checkEvents(
      [
        { ...good, name: "x" },
        { ...good, startsAt: "algún día" },
        { ...good, startsAt: "2026-12-01T19:00:00+01:00", endsAt: "2026-12-01T21:00:00+01:00" },
        { ...good, location: null },
        { ...good, sourceUrl: undefined },
      ],
      now,
    );
    expect(r.events).toEqual([]);
    expect(r.problems.map((p) => p.problem)).toEqual([
      "sin nombre",
      "fechas ilegibles o el final no va después del inicio",
      "ya ha terminado",
      "sin coordenadas",
      "sin enlace a la fuente",
    ]);
  });
});

describe("chunk", () => {
  it("parte en lotes sin perder ninguno", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([], 2)).toEqual([]);
  });
});
