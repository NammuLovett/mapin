import type { Campaign, Place } from "@/lib/types";

/**
 * DEMO para la Cámara de Comercio: comercios y campaña DE EJEMPLO.
 *
 * - Los nombres son inventados. Ninguna de estas tiendas se ha adherido a Mapin; si alguno coincide con
 *   una tienda real es casualidad. En pantalla siempre llevan la etiqueta «Ejemplo».
 * - No entran en el catálogo de Ceuta ni en Supabase: solo se usan en /camara.
 * - Las compras del panel son simuladas (generador con semilla fija) y no son una previsión.
 */

export interface DemoShop {
  slug: string;
  name: string;
  rubro: DemoRubro;
  location: { lat: number; lng: number };
  /** Peso relativo de compras en la simulación (1 = normal). */
  weight: number;
  /** Ticket medio simulado en euros. */
  ticket: number;
}

export type DemoRubro =
  | "cafe-te"
  | "alimentacion"
  | "bebe-infancia"
  | "moda"
  | "hogar"
  | "salud-belleza"
  | "libros-ocio"
  | "restauracion";

// Repartidos a lo largo del eje Plaza de África → calle Real (centro). Posiciones aproximadas, de ejemplo.
const A = { lat: 35.8886, lng: -5.3165 };
const B = { lat: 35.8869, lng: -5.3062 };
const along = (f: number, off: number) => ({
  lat: +(A.lat + (B.lat - A.lat) * f + off).toFixed(5),
  lng: +(A.lng + (B.lng - A.lng) * f).toFixed(5),
});

const raw: [string, string, DemoRubro, number, number][] = [
  ["cafe-la-esquina", "Café La Esquina", "cafe-te", 1.6, 6],
  ["teteria-hierbabuena", "Tetería Hierbabuena", "cafe-te", 1.3, 7],
  ["panaderia-el-horno", "Panadería El Horno", "alimentacion", 1.8, 9],
  ["fruteria-la-cesta", "Frutería La Cesta", "alimentacion", 1.4, 14],
  ["ultramarinos-el-faro", "Ultramarinos El Faro", "alimentacion", 1.1, 22],
  ["especias-y-granos", "Especias y Granos", "alimentacion", 0.9, 16],
  ["peques-y-mas", "Peques y Más", "bebe-infancia", 0.7, 38],
  ["jugueteria-el-trompo", "Juguetería El Trompo", "bebe-infancia", 0.8, 27],
  ["moda-levante", "Moda Levante", "moda", 1.0, 46],
  ["calzados-el-paso", "Calzados El Paso", "moda", 0.8, 58],
  ["boutique-poniente", "Boutique Poniente", "moda", 0.6, 64],
  ["casa-y-menaje", "Casa y Menaje", "hogar", 0.6, 31],
  ["ferreteria-la-llave", "Ferretería La Llave", "hogar", 0.9, 18],
  ["herbolario-la-salvia", "Herbolario La Salvia", "salud-belleza", 0.7, 21],
  ["perfumeria-azahar", "Perfumería Azahar", "salud-belleza", 0.8, 34],
  ["libreria-el-estrecho", "Librería El Estrecho", "libros-ocio", 0.9, 19],
  ["papeleria-el-lapiz", "Papelería El Lápiz", "libros-ocio", 0.7, 11],
  ["bar-la-terraza", "Bar La Terraza", "restauracion", 1.5, 15],
  ["churreria-el-paseo", "Churrería El Paseo", "restauracion", 1.2, 7],
  ["casa-de-comidas-la-lonja", "Casa de comidas La Lonja", "restauracion", 1.0, 24],
];

export const demoShops: DemoShop[] = raw.map(([slug, name, rubro, weight, ticket], i) => ({
  slug,
  name,
  rubro,
  weight,
  ticket,
  // Zigzag a ambos lados de la calle para que los pines no se monten.
  location: along(i / (raw.length - 1), (i % 2 === 0 ? 1 : -1) * (0.00018 + (i % 3) * 0.00012)),
}));

/** Los comercios de ejemplo como sitios de Mapin (para pintarlos en el mapa). */
export const demoShopPlaces: Place[] = demoShops.map((s) => ({
  slug: s.slug,
  kind: "shop",
  status: "published",
  name: s.name,
  neighborhood: "centro",
  categories: ["comercio", s.rubro],
  location: s.location,
  summary: "",
  description: "",
  tip: null,
  indoor: true,
  bestWithWind: null,
  checkInRadius: 50,
  startsAt: null,
  endsAt: null,
  venue: null,
  hours: null,
  photo: null,
  howTo: null,
  more: null,
  sources: [],
  shop: { perk: null, purchases: true, confirmed: false },
}));

/** Campaña de ejemplo, con las mismas reglas que el modelo de campañas de Mapin. */
export const demoCampaign: Campaign = {
  slug: "primavera-en-el-centro-ejemplo",
  name: "Primavera en el centro",
  organizer: "Cámara de Comercio de Ceuta",
  startsAt: "2027-03-15T00:00:00+01:00",
  endsAt: "2027-04-25T23:59:59+02:00",
  distinctShops: 5,
  rubros: [],
  prize: "[PENDIENTE: premio del sorteo]",
};

export const CAMPAIGN_DAYS = 42;

/** Compra confirmada por la tienda (simulada). El importe lo teclea la tienda al confirmar. */
export interface DemoPurchase {
  /** Día de la campaña, AAAA-MM-DD. */
  day: string;
  shop: string;
  /** Importe en euros, con céntimos. */
  amount: number;
  /** Código seudónimo del participante (nunca nombre ni teléfono). */
  participant: number;
}

/** PRNG con semilla (mulberry32): los mismos datos en cada carga y en las capturas. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const CAMPAIGN_FIRST_DAY = "2027-03-15";

/**
 * Genera las compras simuladas. Cada participante compra en unos pocos comercios (más en los populares),
 * los fines de semana hay más movimiento y la campaña arranca fuerte, baja y repunta al final.
 */
export function simulatePurchases(participants = 860, seed = 2027): DemoPurchase[] {
  const r = rng(seed);
  const totalW = demoShops.reduce((s, x) => s + x.weight, 0);
  const pickShop = () => {
    let x = r() * totalW;
    for (const s of demoShops) {
      x -= s.weight;
      if (x <= 0) return s;
    }
    return demoShops[demoShops.length - 1];
  };
  const dayWeight = (i: number) => {
    const dow = (1 + i) % 7; // 15-03-2027 es lunes → i=0 lunes
    const weekend = dow === 6 || dow === 0 ? 1.6 : 1;
    const curve = 1.3 - 0.5 * Math.sin((Math.PI * i) / (CAMPAIGN_DAYS - 1));
    return weekend * curve;
  };
  const dayWeights = Array.from({ length: CAMPAIGN_DAYS }, (_, i) => dayWeight(i));
  const dayTotal = dayWeights.reduce((a, b) => a + b, 0);
  const pickDay = () => {
    let x = r() * dayTotal;
    for (let i = 0; i < CAMPAIGN_DAYS; i++) {
      x -= dayWeights[i];
      if (x <= 0) return i;
    }
    return CAMPAIGN_DAYS - 1;
  };

  const out: DemoPurchase[] = [];
  for (let p = 1; p <= participants; p++) {
    // Cuántos comercios distintos visita: 1-8, con cola (unos pocos llegan a 5 o más).
    const u = r();
    const n = u < 0.32 ? 1 : u < 0.55 ? 2 : u < 0.71 ? 3 : u < 0.8 ? 4 : u < 0.92 ? 5 : u < 0.97 ? 6 : 8;
    const seen = new Set<string>();
    let guard = 0;
    while (seen.size < n && guard++ < 50) {
      const s = pickShop();
      if (seen.has(s.slug)) continue;
      seen.add(s.slug);
      const day = addDays(CAMPAIGN_FIRST_DAY, pickDay());
      const amount = Math.max(1.5, s.ticket * (0.45 + r() * 1.25));
      out.push({ day, shop: s.slug, amount: Math.round(amount * 100) / 100, participant: p });
      // Algunos repiten en el mismo comercio otro día (no suma para la campaña, sí para el importe).
      if (r() < 0.18) {
        const again = addDays(CAMPAIGN_FIRST_DAY, pickDay());
        if (again !== day)
          out.push({ day: again, shop: s.slug, amount: Math.round(s.ticket * (0.5 + r()) * 100) / 100, participant: p });
      }
    }
  }
  return out.sort((a, b) => a.day.localeCompare(b.day) || a.shop.localeCompare(b.shop));
}

export { addDays as addCampaignDays };
