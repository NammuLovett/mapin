"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { CATEGORY_GROUPS, type CategoryGroup } from "./categories";
import { isDemo } from "./env";
import { getSupabaseBrowser } from "./supabase-browser";

const KEY = "mapin:gustos";
const listeners = new Set<() => void>();
const VALID = new Set<string>(CATEGORY_GROUPS.map((g) => g.slug));

function writeLocal(next: string[]) {
  try {
    if (next.length) localStorage.setItem(KEY, next.join(","));
    else localStorage.removeItem(KEY);
  } catch {
    /* modo privado */
  }
  listeners.forEach((l) => l());
}

/** Con sesión (anónima o con correo), los gustos también van a la cuenta para no perderlos al cambiar de móvil. */
async function remote() {
  if (isDemo) return null;
  const sb = await getSupabaseBrowser();
  const { data } = await sb.auth.getSession();
  return data.session ? { sb, user: data.session.user.id } : null;
}

let synced = false;
/** Una vez por carga: junta los gustos del móvil y los de la cuenta. */
async function syncOnce() {
  if (synced) return;
  synced = true;
  try {
    const r = await remote();
    if (!r) return;
    const { data, error } = await r.sb.from("user_likes").select("category_group");
    if (error) throw error;
    const server = (data ?? []).map((x) => x.category_group as string).filter((x) => VALID.has(x));
    const local = (localStorage.getItem(KEY) ?? "").split(",").filter((x) => VALID.has(x));
    const missing = local.filter((x) => !server.includes(x));
    if (missing.length)
      await r.sb.from("user_likes").upsert(missing.map((g) => ({ user_id: r.user, category_group: g })));
    const merged = [...new Set([...local, ...server])];
    if (merged.length !== local.length) writeLocal(merged);
  } catch (err) {
    console.error("[likes] sync", err);
  }
}

async function pushToggle(g: CategoryGroup, on: boolean) {
  try {
    const r = await remote();
    if (!r) return;
    const q = on
      ? r.sb.from("user_likes").upsert({ user_id: r.user, category_group: g })
      : r.sb.from("user_likes").delete().eq("category_group", g);
    const { error } = await q;
    if (error) throw error;
  } catch (err) {
    console.error("[likes] save", err);
  }
}

/**
 * Lo que la persona dice que le gusta (playas, museos…). Lo marca ella misma; no se deduce de lo que
 * visita. Se guarda en el dispositivo y, si hay sesión, también en su cuenta (tabla user_likes).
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
      writeLocal(next);
      void pushToggle(g, next.includes(g));
    },
    [likes],
  );
  useEffect(() => {
    void syncOnce();
  }, []);
  return [likes, toggle];
}
