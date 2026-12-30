import type { Catalog, CheckIn, Collection, Level } from "./types";

export interface CollectionProgress {
  collection: Collection;
  done: number;
  total: number;
  complete: boolean;
}

export interface Progress {
  stamps: number;
  totalStamps: number;
  collections: CollectionProgress[];
  completedCollections: number;
  completedNeighborhoods: number;
  completedChallenges: number;
  distinctNeighborhoods: number;
  daysActive: number;
  cityCompletion: number;
  level: Level;
  nextLevel: Level | null;
}

/** Lugares que cuentan para la cartilla: fijos publicados y costumbres. */
export function stampablePlaces(catalog: Catalog) {
  return catalog.places.filter(
    (p) => p.status === "published" && (p.kind === "fixed" || p.kind === "custom"),
  );
}

export function computeProgress(catalog: Catalog, checkIns: CheckIn[], now?: Date): Progress {
  const visited = new Set(checkIns.map((c) => c.place));
  const stampable = stampablePlaces(catalog);
  const stamps = stampable.filter((p) => visited.has(p.slug)).length;

  const collections = catalog.collections.map((collection) => {
    const done = collection.places.filter((s) => visited.has(s)).length;
    const total = collection.places.length;
    return { collection, done, total, complete: total > 0 && done === total };
  });

  const neighborhoods = new Set(
    catalog.places
      .filter((p) => visited.has(p.slug) && p.neighborhood)
      .map((p) => p.neighborhood as string),
  );

  const first = checkIns.reduce<number | null>((min, c) => {
    const t = Date.parse(c.at);
    return min === null || t < min ? t : min;
  }, null);
  // Solo se lee la hora si hay check-ins: así el HTML estático (sin cartilla) no depende del reloj.
  const daysActive = first === null ? 0 : Math.max(0, Math.floor(((now ?? new Date()).getTime() - first) / 86_400_000));

  const fixed = stampable.filter((p) => p.kind === "fixed");
  const cityCompletion = fixed.length
    ? fixed.filter((p) => visited.has(p.slug)).length / fixed.length
    : 0;

  const base = {
    completedCollections: collections.filter((c) => c.complete).length,
    completedNeighborhoods: collections.filter((c) => c.complete && c.collection.kind === "neighborhood").length,
    completedChallenges: collections.filter((c) => c.complete && c.collection.kind !== "neighborhood").length,
    distinctNeighborhoods: neighborhoods.size,
    daysActive,
    cityCompletion,
  };

  const levels = [...catalog.levels].sort((a, b) => a.rank - b.rank);
  let level = levels[0];
  for (const l of levels) {
    if (meetsRequirement(l, base)) level = l;
    else break;
  }
  const nextLevel = levels.find((l) => l.rank === level.rank + 1) ?? null;

  return {
    stamps,
    totalStamps: stampable.length,
    collections,
    ...base,
    level,
    nextLevel,
  };
}

/** Misma regla que la función SQL `mapin.level_for`. Mantener las dos en sincronía. */
export function meetsRequirement(
  level: Level,
  p: {
    completedCollections: number;
    completedNeighborhoods: number;
    completedChallenges: number;
    distinctNeighborhoods: number;
    daysActive: number;
    cityCompletion: number;
  },
): boolean {
  const r = level.requirement;
  return (
    (r.completedNeighborhoods ?? 0) <= p.completedNeighborhoods &&
    (r.completedChallenges ?? 0) <= p.completedChallenges &&
    (r.completedCollections ?? 0) <= p.completedCollections &&
    (r.distinctNeighborhoods ?? 0) <= p.distinctNeighborhoods &&
    (r.daysActive ?? 0) <= p.daysActive &&
    (r.cityCompletion ?? 0) <= p.cityCompletion
  );
}

/** Colecciones que se completan justo con este check-in. */
export function newlyCompleted(catalog: Catalog, before: CheckIn[], placeSlug: string): Collection[] {
  const prev = new Set(before.map((c) => c.place));
  if (prev.has(placeSlug)) return [];
  const next = new Set(prev).add(placeSlug);
  return catalog.collections.filter(
    (c) => c.places.includes(placeSlug) && c.places.every((s) => next.has(s)),
  );
}
