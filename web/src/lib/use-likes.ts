"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { CATEGORY_GROUPS, type CategoryGroup } from "./categories";

const KEY = "mapin:gustos";
const listeners = new Set<() => void>();
const VALID = new Set<string>(CATEGORY_GROUPS.map((g) => g.slug));

/**
 * Lo que la persona dice que le gusta (playas, museos…). Lo marca ella misma y se queda
 * en su dispositivo: no se envía a ningún servidor ni se deduce de lo que visita.
 */
export function useLikes(): [CategoryGroup[], (g: CategoryGroup) => void] {
  const raw = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => {
      try {
        return localStorage.getItem(KEY) ?? "";
      } catch {
        return "";
      }
    },
    () => "",
  );
  const likes = useMemo(
    () => raw.split(",").filter((x): x is CategoryGroup => VALID.has(x)),
    [raw],
  );
  const toggle = useCallback(
    (g: CategoryGroup) => {
      const next = likes.includes(g)
        ? likes.filter((x) => x !== g)
        : [...likes, g];
      try {
        if (next.length) localStorage.setItem(KEY, next.join(","));
        else localStorage.removeItem(KEY);
      } catch {
        /* modo privado */
      }
      listeners.forEach((l) => l());
    },
    [likes],
  );
  return [likes, toggle];
}
