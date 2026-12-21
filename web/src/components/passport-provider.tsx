"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { CheckInRequest } from "@/lib/checkin-rules";
import type { CouponKey } from "@/lib/coupon";
import { isDemo } from "@/lib/env";
import { computeProgress, newlyCompleted, type Progress } from "@/lib/progress";
import { createDemoStore } from "@/lib/store/demo-store";
import { createSupabaseStore } from "@/lib/store/supabase-store";
import { getSupabaseBrowser } from "@/lib/supabase-browser";
import type { CheckInOutcome, PassportStore, ShopUseOutcome, ShopUseRequest } from "@/lib/store/types";
import type { Catalog, CheckIn, Collection, Level, ShopUse, Visit } from "@/lib/types";
import { localizeCatalog, type CatalogTranslation } from "@/lib/catalog-i18n";
import { ceutaEn } from "@/data/ceuta.en";
import { useAppLang } from "@/i18n/app";

export type Celebration = {
  placeSlug: string;
  placeName: string;
  completed: Collection[];
  levelUp: Level | null;
};

interface PassportContext {
  catalog: Catalog;
  checkIns: CheckIn[];
  /** Cada vuelta a un sitio sellado (la primera incluida). Una por sitio y día como mucho. */
  visits: Visit[];
  visited: Set<string>;
  progress: Progress;
  ready: boolean;
  /** No se pudieron leer los sellos guardados (sin red o servidor caído). */
  loadError: boolean;
  reload(): void;
  demo: boolean;
  /** "anonymous": sellos solo en este móvil; "email": cuenta real. */
  account: "none" | "anonymous" | "email";
  checkIn(req: CheckInRequest): Promise<CheckInOutcome>;
  /** Ventajas canjeadas y compras confirmadas en comercios. */
  shopUses: ShopUse[];
  /** Vuelve a leer los canjes (la tienda puede haber escaneado el QR desde su móvil). */
  reloadShopUses(): void;
  couponKey(): Promise<CouponKey | null>;
  confirmShopUse(req: ShopUseRequest): Promise<ShopUseOutcome>;
  celebration: Celebration | null;
  dismissCelebration(): void;
}

const Ctx = createContext<PassportContext | null>(null);

const TRANSLATIONS: Record<string, Record<string, CatalogTranslation>> = { ceuta: { en: ceutaEn } };

export function PassportProvider({ catalog: source, children }: { catalog: Catalog; children: React.ReactNode }) {
  const store = useMemo<PassportStore>(
    () => (isDemo ? createDemoStore(source) : createSupabaseStore()),
    [source],
  );
  // Textos del catálogo en el idioma de la app (nombres de niveles, barrios, resúmenes de los sitios).
  const [lang] = useAppLang();
  const catalog = useMemo(() => localizeCatalog(source, TRANSLATIONS[source.city.slug]?.[lang] ?? null), [source, lang]);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [shopUses, setShopUses] = useState<ShopUse[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [celebration, setCelebration] = useState<Celebration | null>(null);
  const [account, setAccount] = useState<PassportContext["account"]>(isDemo ? "anonymous" : "none");

  useEffect(() => {
    if (isDemo) return;
    let unsubscribe = () => {};
    let alive = true;
    const update = (user: { is_anonymous?: boolean } | null | undefined) =>
      alive && setAccount(!user ? "none" : user.is_anonymous ? "anonymous" : "email");
    getSupabaseBrowser().then((sb) => {
      if (!alive) return;
      sb.auth.getSession().then(({ data }) => update(data.session?.user));
      const { data } = sb.auth.onAuthStateChange((_e, session) => update(session?.user));
      unsubscribe = () => data.subscription.unsubscribe();
    });
    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    let alive = true;
    store
      .load()
      .then((c) => {
        if (!alive) return;
        setCheckIns(c.checkIns);
        setVisits(c.visits);
        setLoadError(false);
      })
      .catch((e) => {
        console.error("[cartilla]", e);
        if (alive) setLoadError(true);
      })
      .finally(() => alive && setReady(true));
    store
      .loadShopUses()
      .then((u) => alive && setShopUses(u))
      .catch((e) => console.error("[comercio]", e));
    return () => {
      alive = false;
    };
  }, [store, attempt]);

  const reloadShopUses = useCallback(() => {
    store.loadShopUses().then(setShopUses).catch((e) => console.error("[comercio]", e));
  }, [store]);
  // Estable: el QR del cupón la pide una vez al montarse.
  const couponKey = useCallback(() => store.couponKey(), [store]);

  const confirmShopUse = useCallback(
    async (req: ShopUseRequest) => {
      const outcome = await store.confirmShopUse(req);
      if (outcome.ok) setShopUses((u) => [...u, outcome.use]);
      return outcome;
    },
    [store],
  );

  const progress = useMemo(() => computeProgress(catalog, checkIns), [catalog, checkIns]);
  const visited = useMemo(() => new Set(checkIns.map((c) => c.place)), [checkIns]);

  const checkIn = useCallback(
    async (req: CheckInRequest) => {
      const outcome = await store.checkIn(req);
      if (outcome.ok && outcome.visitAdded) {
        setVisits((v) => [...v, { place: req.place, at: new Date().toISOString() }]);
      }
      if (outcome.ok && !outcome.alreadyHad) {
        const before = checkIns;
        const after = [...before, outcome.checkIn];
        const prevLevel = computeProgress(catalog, before).level;
        const nextLevel = computeProgress(catalog, after).level;
        setCheckIns(after);
        setCelebration({
          placeSlug: req.place,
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
    visits,
    visited,
    progress,
    ready,
    loadError,
    reload: () => setAttempt((a) => a + 1),
    demo: isDemo,
    account,
    checkIn,
    shopUses,
    reloadShopUses,
    couponKey,
    confirmShopUse,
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
