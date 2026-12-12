"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { CheckInRequest } from "@/lib/checkin-rules";
import { isDemo } from "@/lib/env";
import { computeProgress, newlyCompleted, type Progress } from "@/lib/progress";
import { createDemoStore } from "@/lib/store/demo-store";
import { createSupabaseStore } from "@/lib/store/supabase-store";
import type { CheckInOutcome, PassportStore } from "@/lib/store/types";
import type { Catalog, CheckIn, Collection, Level } from "@/lib/types";

export type Celebration = {
  placeName: string;
  completed: Collection[];
  levelUp: Level | null;
};

interface PassportContext {
  catalog: Catalog;
  checkIns: CheckIn[];
  visited: Set<string>;
  progress: Progress;
  ready: boolean;
  demo: boolean;
  checkIn(req: CheckInRequest): Promise<CheckInOutcome>;
  celebration: Celebration | null;
  dismissCelebration(): void;
}

const Ctx = createContext<PassportContext | null>(null);

export function PassportProvider({ catalog, children }: { catalog: Catalog; children: React.ReactNode }) {
  const store = useMemo<PassportStore>(
    () => (isDemo ? createDemoStore(catalog) : createSupabaseStore()),
    [catalog],
  );
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [ready, setReady] = useState(false);
  const [celebration, setCelebration] = useState<Celebration | null>(null);

  useEffect(() => {
    let alive = true;
    store
      .load()
      .then((c) => alive && setCheckIns(c))
      .catch((e) => console.error("[cartilla]", e))
      .finally(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, [store]);

  const progress = useMemo(() => computeProgress(catalog, checkIns), [catalog, checkIns]);
  const visited = useMemo(() => new Set(checkIns.map((c) => c.place)), [checkIns]);

  const checkIn = useCallback(
    async (req: CheckInRequest) => {
      const outcome = await store.checkIn(req);
      if (outcome.ok && !outcome.alreadyHad) {
        const before = checkIns;
        const after = [...before, outcome.checkIn];
        const prevLevel = computeProgress(catalog, before).level;
        const nextLevel = computeProgress(catalog, after).level;
        setCheckIns(after);
        setCelebration({
          placeName: catalog.places.find((p) => p.slug === req.place)?.name ?? "",
          completed: newlyCompleted(catalog, before, req.place),
          levelUp: nextLevel.rank > prevLevel.rank ? nextLevel : null,
        });
      }
      return outcome;
    },
    [store, checkIns, catalog],
  );

  const value: PassportContext = {
    catalog,
    checkIns,
    visited,
    progress,
    ready,
    demo: isDemo,
    checkIn,
    celebration,
    dismissCelebration: () => setCelebration(null),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePassport() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("usePassport fuera de PassportProvider");
  return ctx;
}
