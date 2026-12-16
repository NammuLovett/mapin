import { describe, expect, it } from "vitest";
import { ceuta } from "@/data/ceuta";
import { agenda, eventState, formatEventDates, thisWeek } from "@/lib/agenda";

const ev = (slug: string) => ceuta.places.find((p) => p.slug === slug)!;
const until = (d: string) => `hasta el ${d}`;

describe("agenda", () => {
  const now = new Date("2026-12-16T21:30:00+01:00");

  it("marca en marcha, pronto, más adelante y terminado", () => {
    expect(eventState(ev("zambomba-jovenes-2026"), now)).toBe("live");
    expect(eventState(ev("drones-navidad-2026"), now)).toBe("soon");
    expect(eventState(ev("cabalgata-reyes-2027"), now)).toBe("later");
    expect(eventState(ev("zambomba-jovenes-2026"), new Date("2026-12-17T10:00:00+01:00"))).toBe("past");
  });

  it("pone primero lo que está en marcha y deja fuera lo terminado", () => {
    const list = agenda(ceuta.places, now);
    const firstNotLive = list.findIndex((x) => x.state !== "live");
    expect(list.slice(0, firstNotLive).every((x) => x.state === "live")).toBe(true);
    expect(list.some((x) => x.place.slug === "zambomba-jovenes-2026")).toBe(true);
    expect(agenda(ceuta.places, new Date("2026-12-17T10:00:00+01:00")).some((x) => x.place.slug === "zambomba-jovenes-2026")).toBe(false);
  });

  it("esta semana no incluye lo que empieza dentro de más de 7 días", () => {
    const week = thisWeek(ceuta.places, now).map((x) => x.place.slug);
    expect(week).toContain("belen-viviente-2026");
    expect(week).not.toContain("cabalgata-reyes-2027");
  });

  it("formatea fechas en hora de Ceuta", () => {
    expect(formatEventDates(ev("belen-viviente-2026"), "es", now, until)).toBe("sáb 19 dic");
    expect(formatEventDates(ev("pista-de-hielo-2026"), "es", now, until)).toBe("18 dic – 10 ene");
    expect(formatEventDates(ev("mercadillo-navideno-2026"), "es", now, until)).toBe("hasta el 20 dic");
  });
});
