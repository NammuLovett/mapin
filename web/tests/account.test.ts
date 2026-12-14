import { describe, expect, it } from "vitest";
import { cleanProfile, emptyProfile, withoutStats } from "../src/lib/account";

describe("perfil", () => {
  it("la comunidad solo se guarda si vive en España", () => {
    expect(cleanProfile({ ...emptyProfile, homeCountry: "FR", homeRegion: "01" }).homeRegion).toBeNull();
    expect(cleanProfile({ ...emptyProfile, homeCountry: "ES", homeRegion: "18" }).homeRegion).toBe("18");
    expect(cleanProfile({ ...emptyProfile, homeCountry: "ES", homeRegion: "99" }).homeRegion).toBeNull();
  });

  it("el nombre se recorta y vacío no se guarda", () => {
    expect(cleanProfile({ ...emptyProfile, displayName: "   " }).displayName).toBeNull();
    expect(cleanProfile({ ...emptyProfile, displayName: "x".repeat(60) }).displayName).toHaveLength(40);
  });

  it("sin consentimiento no quedan datos para estadísticas, pero sí el nombre", () => {
    const p = withoutStats({ displayName: "Ana", visitorType: "visitor", homeCountry: "ES", homeRegion: "01", ageBand: "18-24" });
    expect(p).toEqual({ ...emptyProfile, displayName: "Ana" });
  });
});
