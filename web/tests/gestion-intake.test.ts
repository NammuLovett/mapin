import { describe, expect, it } from "vitest";
import { intakeRecords, normalizeIntake, parseWhen } from "@/lib/gestion/intake";

describe("entrada automática", () => {
  it("entiende fechas habituales en hora de Ceuta", () => {
    expect(parseWhen("05/01/2027", "19:00", "00:00")).toBe("2027-01-05T18:00:00.000Z");
    expect(parseWhen("2027-07-05 19:30", null, "00:00")).toBe("2027-07-05T17:30:00.000Z");
    expect(parseWhen("5-1-2027", null, "23:59")).toBe("2027-01-05T22:59:00.000Z");
    expect(parseWhen("2027-01-05T19:00:00+01:00", null, "00:00")).toBe("2027-01-05T18:00:00.000Z");
    expect(parseWhen("el sábado", null, "00:00")).toBeNull();
  });

  it("traduce nombres de campo en español", () => {
    const n = normalizeIntake({
      Nombre: "Concierto de Reyes",
      Fecha: "05/01/2027",
      Hora: "19:00",
      "Lugar": "Plaza de los Reyes",
      Descripción: "Villancicos.",
      Enlace: "https://example.org",
      "Correo": "a@b.es",
      Organizador: "Banda de Música",
      estado: "published",
    });
    expect(n).toEqual({
      kind: "event",
      name: "Concierto de Reyes",
      startsAt: "2027-01-05T18:00:00.000Z",
      endsAt: "2027-01-05T22:59:00.000Z",
      venue: "Plaza de los Reyes",
      hours: null,
      summary: null,
      description: "Villancicos.",
      location: null,
      sourceUrl: "https://example.org",
      contactName: "Banda de Música",
      contact: "a@b.es",
    });
  });

  it("sitios, coordenadas y enlaces que no lo son", () => {
    const n = normalizeIntake({ title: "Mirador nuevo", type: "sitio", ubicacion: "35.889, -5.31", url: "instagram @algo" });
    expect(n).toMatchObject({ kind: "fixed", location: { lat: 35.889, lng: -5.31 }, venue: null, sourceUrl: null, startsAt: null });
  });

  it("sin nombre no vale; fin antes del inicio se descarta", () => {
    expect(normalizeIntake({ fecha: "2027-01-05" })).toEqual({ error: "name_required" });
    expect(normalizeIntake({ nombre: "Algo raro", inicio: "2027-01-05 20:00", fin: "2027-01-05 19:00" })).toMatchObject({ endsAt: null });
  });

  it("lee listas, {items}, y webhooks tipo [{label, value}]", () => {
    expect(intakeRecords([{ a: 1 }, { b: 2 }])).toHaveLength(2);
    expect(intakeRecords({ items: [{ a: 1 }] })).toEqual([{ a: 1 }]);
    expect(intakeRecords({ eventType: "FORM_RESPONSE", data: { fields: [{ label: "Nombre", value: "X" }, { label: "Fecha", value: "2027-01-05" }] } })).toEqual([
      { Nombre: "X", Fecha: "2027-01-05" },
    ]);
    expect(intakeRecords({ nombre: "Suelto" })).toEqual([{ nombre: "Suelto" }]);
    expect(intakeRecords("texto")).toEqual([]);
  });
});
