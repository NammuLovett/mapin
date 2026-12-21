import { describe, expect, it } from "vitest";
import { ceuta } from "@/data/ceuta";
import { MAX_PER_DAY, MAX_PER_HOUR, checkPace, validateCheckIn } from "@/lib/checkin-rules";

const place = (slug: string) => ceuta.places.find((p) => p.slug === slug);
const murallas = place("murallas-reales")!;

describe("validateCheckIn", () => {
  it("el QR ya no da sello (solo GPS)", () => {
    expect(validateCheckIn(murallas, { place: murallas.slug, method: "qr", token: "lo-que-sea" })).toEqual({
      ok: false,
      reason: "method_not_allowed",
    });
  });
  it("GPS dentro del radio vale, lejos no", () => {
    const near = { lat: murallas.location!.lat + 0.0003, lng: murallas.location!.lng };
    const far = { lat: murallas.location!.lat + 0.01, lng: murallas.location!.lng };
    expect(validateCheckIn(murallas, { place: murallas.slug, method: "gps", position: near }).ok).toBe(true);
    const r = validateCheckIn(murallas, { place: murallas.slug, method: "gps", position: far });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.reason).toBe("too_far");
  });
  it("por honor solo en costumbres", () => {
    expect(validateCheckIn(place("te-moruno"), { place: "te-moruno", method: "honor" }).ok).toBe(true);
    expect(validateCheckIn(murallas, { place: murallas.slug, method: "honor" }).ok).toBe(false);
  });
  it("eventos solo mientras están en curso", () => {
    const ev = place("mercadillo-navideno-2026")!;
    const req = { place: ev.slug, method: "gps" as const, position: ev.location! };
    expect(validateCheckIn(ev, req, new Date("2026-12-19T12:00:00+01:00")).ok).toBe(true);
    expect(validateCheckIn(ev, req, new Date("2026-12-25T12:00:00+01:00")).ok).toBe(false);
  });
});

describe("checkPace", () => {
  const plaza = place("plaza-de-africa")!;
  const hacho = place("fortaleza-del-hacho")!;
  const now = new Date("2026-12-19T12:00:00+01:00");
  const ago = (min: number) => new Date(now.getTime() - min * 60_000).toISOString();
  const fixed = ceuta.places.filter((p) => p.kind === "fixed" && p.slug !== plaza.slug);
  const stamps = (n: number, min: number) => fixed.slice(0, n).map((p) => ({ place: p.slug, method: "honor" as const, at: ago(min) }));

  it("sin historial, adelante", () => {
    expect(checkPace(plaza, { checkIns: [], visits: [] }, ceuta, now)).toBeNull();
  });
  it("de la plaza de África al Hacho en un segundo, no; en diez minutos, sí", () => {
    const from = (min: number) => ({ checkIns: [{ place: plaza.slug, method: "gps" as const, at: ago(min) }], visits: [] });
    expect(checkPace(hacho, from(1 / 60), ceuta, now)).toBe("too_fast");
    expect(checkPace(hacho, from(10), ceuta, now)).toBeNull();
  });
  it("dos sitios pegados se pueden sellar seguidos", () => {
    const history = { checkIns: [{ place: plaza.slug, method: "gps" as const, at: ago(0) }], visits: [] };
    expect(checkPace(place("santuario-de-africa")!, history, ceuta, now)).toBeNull();
  });
  it("tope por hora, y pasada la hora se puede", () => {
    expect(checkPace(plaza, { checkIns: stamps(MAX_PER_HOUR - 1, 30), visits: [] }, ceuta, now)).toBeNull();
    expect(checkPace(plaza, { checkIns: stamps(MAX_PER_HOUR, 30), visits: [] }, ceuta, now)).toBe("too_many");
    expect(checkPace(plaza, { checkIns: stamps(MAX_PER_HOUR, 61), visits: [] }, ceuta, now)).toBeNull();
  });
  it("tope por día", () => {
    const visits = Array.from({ length: MAX_PER_DAY }, (_, i) => ({ place: plaza.slug, at: ago(120 + i) }));
    expect(checkPace(plaza, { checkIns: [], visits }, ceuta, now)).toBe("too_many");
  });
  it("el primer sello y su visita cuentan una vez", () => {
    const checkIns = stamps(MAX_PER_HOUR - 1, 30);
    const visits = checkIns.map((c) => ({ place: c.place, at: c.at }));
    expect(checkPace(plaza, { checkIns, visits }, ceuta, now)).not.toBe("too_many");
  });
});
