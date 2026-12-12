import { describe, expect, it } from "vitest";
import { ceuta } from "@/data/ceuta";
import { validateCheckIn } from "@/lib/checkin-rules";

const place = (slug: string) => ceuta.places.find((p) => p.slug === slug);
const token = (_p: unknown, t: string) => t === "ok";
const murallas = place("murallas-reales")!;

describe("validateCheckIn", () => {
  it("QR válido da sello", () => {
    expect(validateCheckIn(murallas, { place: murallas.slug, method: "qr", token: "ok" }, token).ok).toBe(true);
  });
  it("QR con token falso se rechaza", () => {
    expect(validateCheckIn(murallas, { place: murallas.slug, method: "qr", token: "no" }, token)).toEqual({
      ok: false,
      reason: "bad_token",
    });
  });
  it("GPS dentro del radio vale, lejos no", () => {
    const near = { lat: murallas.location!.lat + 0.0003, lng: murallas.location!.lng };
    const far = { lat: murallas.location!.lat + 0.01, lng: murallas.location!.lng };
    expect(validateCheckIn(murallas, { place: murallas.slug, method: "gps", position: near }, token).ok).toBe(true);
    const r = validateCheckIn(murallas, { place: murallas.slug, method: "gps", position: far }, token);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.reason).toBe("too_far");
  });
  it("por honor solo en costumbres", () => {
    expect(validateCheckIn(place("te-moruno"), { place: "te-moruno", method: "honor" }, token).ok).toBe(true);
    expect(validateCheckIn(murallas, { place: murallas.slug, method: "honor" }, token).ok).toBe(false);
  });
  it("eventos solo mientras están en curso", () => {
    const ev = place("evento-ejemplo-revellin")!;
    const req = { place: ev.slug, method: "qr" as const, token: "ok" };
    expect(validateCheckIn(ev, req, token, new Date("2026-12-19T12:00:00+01:00")).ok).toBe(true);
    expect(validateCheckIn(ev, req, token, new Date("2026-12-25T12:00:00+01:00")).ok).toBe(false);
  });
});
