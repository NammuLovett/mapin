import { describe, expect, it } from "vitest";
import { ceuta } from "@/data/ceuta";
import { validateCheckIn } from "@/lib/checkin-rules";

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
