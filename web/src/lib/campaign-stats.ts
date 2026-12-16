/**
 * Resultados de una campaña de comercio para quien la organiza (p. ej. la Cámara).
 * Todo agregado: compras, importes, comercios y participantes con código seudónimo.
 * La organización nunca recibe nombres ni teléfonos; el sorteo lo hace Mapin.
 */

export interface PurchaseRow {
  day: string; // AAAA-MM-DD
  shop: string;
  amount: number;
  participant: number;
}

export interface ShopRef {
  slug: string;
  name: string;
  rubro: string;
}

export interface CampaignStats {
  purchases: number;
  amount: number;
  avgTicket: number;
  participants: number;
  /** Participantes con compra en N comercios distintos o más (entran en el sorteo). */
  qualified: number;
  shopsWithSales: number;
  byDay: { day: string; purchases: number; amount: number }[];
  byWeek: { week: number; from: string; purchases: number; amount: number }[];
  byShop: { slug: string; name: string; rubro: string; purchases: number; amount: number; people: number }[];
  byRubro: { rubro: string; purchases: number; amount: number }[];
  /** Cuántos participantes llevan 1, 2, 3… comercios distintos (el último cubo es «N o más»). */
  funnel: { shops: number; people: number }[];
}

const round2 = (n: number) => Math.round(n * 100) / 100;

function dayIndex(first: string, day: string) {
  return Math.round((Date.parse(`${day}T12:00:00Z`) - Date.parse(`${first}T12:00:00Z`)) / 86_400_000);
}

/**
 * Calcula los resultados. `rows` ya viene filtrado por el periodo elegido; los participantes que entran
 * en el sorteo se cuentan sobre las filas que se pasen (para el total de la campaña, pasar todas).
 */
export function campaignStats(
  rows: PurchaseRow[],
  shops: ShopRef[],
  opts: { firstDay: string; days: number; distinctShops: number },
): CampaignStats {
  const shopBy = new Map(shops.map((s) => [s.slug, s]));
  const amount = round2(rows.reduce((s, r) => s + r.amount, 0));

  const perPerson = new Map<number, Set<string>>();
  for (const r of rows) {
    const set = perPerson.get(r.participant) ?? new Set<string>();
    set.add(r.shop);
    perPerson.set(r.participant, set);
  }

  const byDayMap = new Map<string, { purchases: number; amount: number }>();
  for (let i = 0; i < opts.days; i++) {
    const d = new Date(`${opts.firstDay}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    byDayMap.set(d.toISOString().slice(0, 10), { purchases: 0, amount: 0 });
  }
  for (const r of rows) {
    const x = byDayMap.get(r.day);
    if (!x) continue;
    x.purchases++;
    x.amount += r.amount;
  }
  const byDay = [...byDayMap].map(([day, x]) => ({ day, purchases: x.purchases, amount: round2(x.amount) }));

  const weeks = Math.ceil(opts.days / 7);
  const byWeek = Array.from({ length: weeks }, (_, w) => {
    const slice = byDay.slice(w * 7, w * 7 + 7);
    return {
      week: w + 1,
      from: slice[0].day,
      purchases: slice.reduce((s, x) => s + x.purchases, 0),
      amount: round2(slice.reduce((s, x) => s + x.amount, 0)),
    };
  });

  const shopAgg = new Map<string, { purchases: number; amount: number; people: Set<number> }>();
  for (const s of shops) shopAgg.set(s.slug, { purchases: 0, amount: 0, people: new Set() });
  for (const r of rows) {
    const x = shopAgg.get(r.shop);
    if (!x) continue;
    x.purchases++;
    x.amount += r.amount;
    x.people.add(r.participant);
  }
  const byShop = [...shopAgg]
    .map(([slug, x]) => ({
      slug,
      name: shopBy.get(slug)?.name ?? slug,
      rubro: shopBy.get(slug)?.rubro ?? "",
      purchases: x.purchases,
      amount: round2(x.amount),
      people: x.people.size,
    }))
    .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));

  const rubroAgg = new Map<string, { purchases: number; amount: number }>();
  for (const s of byShop) {
    const x = rubroAgg.get(s.rubro) ?? { purchases: 0, amount: 0 };
    x.purchases += s.purchases;
    x.amount += s.amount;
    rubroAgg.set(s.rubro, x);
  }
  const byRubro = [...rubroAgg]
    .map(([rubro, x]) => ({ rubro, purchases: x.purchases, amount: round2(x.amount) }))
    .sort((a, b) => b.amount - a.amount);

  const n = opts.distinctShops;
  const funnel = Array.from({ length: n }, (_, i) => ({ shops: i + 1, people: 0 }));
  for (const set of perPerson.values()) funnel[Math.min(set.size, n) - 1].people++;

  return {
    purchases: rows.length,
    amount,
    avgTicket: rows.length ? round2(amount / rows.length) : 0,
    participants: perPerson.size,
    qualified: funnel[n - 1]?.people ?? 0,
    shopsWithSales: byShop.filter((s) => s.purchases > 0).length,
    byDay,
    byWeek,
    byShop,
    byRubro,
    funnel,
  };
}

/** Filas del periodo elegido: toda la campaña (week = null) o una semana (1, 2…). */
export function rowsInWeek<T extends { day: string }>(rows: T[], firstDay: string, week: number | null): T[] {
  if (week === null) return rows;
  return rows.filter((r) => Math.floor(dayIndex(firstDay, r.day) / 7) + 1 === week);
}

/** CSV con punto y coma y coma decimal (lo que abre bien Excel en español). Campos con comillas si hace falta. */
export function toCsv(header: string[], rows: (string | number)[][]): string {
  const cell = (v: string | number) => {
    const s = typeof v === "number" ? String(v).replace(".", ",") : v;
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  // BOM para que Excel lea bien las tildes.
  return "\uFEFF" + [header, ...rows].map((r) => r.map(cell).join(";")).join("\r\n") + "\r\n";
}
