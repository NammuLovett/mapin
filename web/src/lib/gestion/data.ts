"use client";

import { distanceMeters } from "@/lib/geo";
import { isDemo } from "@/lib/env";
import { getSupabaseBrowser } from "@/lib/supabase-browser";
import type { Catalog } from "@/lib/types";
import { blankPlace } from "./blank";
import { demoPeople, demoStaffSeed, simulate } from "./demo";
import { computeStats, todayInCeuta } from "./stats";
import type { Bucket, GestionCity, GestionMe, IntakeKey, GestionPlace, GestionStats, PeoplePage, PlaceEdit, Proposal, PublicProposal, StaffMember, StaffRole } from "./types";
import type { ImportItem } from "./transfer";

/**
 * Datos de la gestión. Con Supabase, todo pasa por las funciones gestion_* (que comprueban el rol).
 * Sin Supabase (modo demo), el catálogo de ejemplo con los cambios guardados en este navegador
 * y estadísticas simuladas.
 */

export type GestionError =
  | "forbidden"
  | "bad_slug"
  | "slug_taken"
  | "name_required"
  | "location_required"
  | "too_far_from_city"
  | "event_dates_required"
  | "no_such_user"
  | "rate_limited"
  | "not_pending"
  | "empty_file"
  | "too_many_rows"
  | "label_required"
  | "unknown";

export class GestionFailure extends Error {
  constructor(public code: GestionError) {
    super(code);
  }
}

export interface Lists {
  neighborhoods: { slug: string; name: string }[];
  categories: { slug: string; name: string }[];
}

export interface GestionApi {
  demo: boolean;
  me(): Promise<GestionMe | null>;
  places(city: string): Promise<GestionPlace[]>;
  lists(city: string): Promise<Lists>;
  save(city: GestionCity, place: GestionPlace, isNew: boolean): Promise<GestionPlace>;
  history(city: string, slug: string): Promise<PlaceEdit[]>;
  stats(city: string, from: string, to: string, bucket: Bucket): Promise<GestionStats>;
  people(search: string, offset: number): Promise<PeoplePage>;
  staff(): Promise<StaffMember[]>;
  grant(email: string, city: string, role: Exclude<StaffRole, "admin">, organization: string): Promise<void>;
  revoke(email: string, city: string): Promise<void>;
  /** Editor: guarda en bloque (todo o nada). */
  importPlaces(city: GestionCity, items: ImportItem[]): Promise<{ created: number; updated: number }>;
  /** Colaborador (o editor): manda a la bandeja. */
  propose(city: string, items: ImportItem[], source: string): Promise<number>;
  proposals(city: string, status: "pending" | "all"): Promise<Proposal[]>;
  review(city: GestionCity, id: number, accept: boolean, note: string, apply?: boolean): Promise<void>;
  /** Editor: claves de la entrada automática (API). */
  intakeKeys(city: string): Promise<IntakeKey[]>;
  /** Devuelve la clave entera; no se vuelve a poder ver. */
  createIntakeKey(city: string, label: string): Promise<string>;
  revokeIntakeKey(city: string, id: number): Promise<void>;
}

/** Formulario público: cualquiera, sin cuenta. Devuelve el slug propuesto. */
export async function proposePublic(city: string, item: PublicProposal, contactName: string, contact: string): Promise<string> {
  if (isDemo) {
    const list = read<Proposal[]>(KEY_PROPOSALS, []);
    const today = list.filter((p) => p.channel === "formulario" && Date.now() - Date.parse(p.at) < 86_400_000);
    if (today.length >= 5) throw new GestionFailure("rate_limited");
    const slug = slugify(item.name) || "propuesta";
    const { sourceUrl, ...rest } = item;
    const data: Partial<GestionPlace> = {
      ...Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== null && v !== "")),
      ...(item.kind === "event" ? { categories: ["evento"] } : {}),
      ...(sourceUrl ? { sources: [{ label: "Enlace de quien lo propone", url: sourceUrl }] } : {}),
    };
    addDemoProposals([{ slug, data, isNew: true, source: "Formulario público", channel: "formulario", contactName: contactName || null, contact: contact || null }]);
    return slug;
  }
  const sb = await getSupabaseBrowser();
  const { data: session } = await sb.auth.getSession();
  if (!session.session) await sb.auth.signInAnonymously();
  return rpc("propose_public", { p_city: city, p_item: item, p_contact_name: contactName || null, p_contact: contact || null });
}

/** Las mismas comprobaciones que gestion_save_place(), para avisar antes de guardar. */
export function validatePlace(p: GestionPlace, center: [number, number]): GestionError | null {
  if (!/^[a-z0-9-]{2,80}$/.test(p.slug)) return "bad_slug";
  if (!p.name.trim()) return "name_required";
  if (!p.location) return p.kind === "custom" ? null : "location_required";
  if (distanceMeters(p.location, { lat: center[1], lng: center[0] }) > 40_000) return "too_far_from_city";
  if (p.kind === "event" && !(p.startsAt && p.endsAt && Date.parse(p.endsAt) > Date.parse(p.startsAt))) return "event_dates_required";
  return null;
}

/** Slug a partir del nombre: «Playa de la Ribera» → playa-de-la-ribera. */
export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

// ---------------------------------------------------------------------------
// Supabase
// ---------------------------------------------------------------------------
function fail(error: { message?: string } | null): never {
  const m = error?.message ?? "";
  const known: GestionError[] = [
    "forbidden", "bad_slug", "name_required", "location_required", "too_far_from_city", "event_dates_required", "no_such_user",
    "rate_limited", "not_pending", "empty_file", "too_many_rows", "label_required",
  ];
  throw new GestionFailure(known.find((k) => m.includes(k)) ?? "unknown");
}

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const sb = await getSupabaseBrowser();
  const { data, error } = await sb.rpc(fn, args);
  if (error) fail(error);
  return data as T;
}

const supabaseApi: GestionApi = {
  demo: false,
  async me() {
    const sb = await getSupabaseBrowser();
    const { data } = await sb.auth.getSession();
    if (!data.session || data.session.user.is_anonymous) return null;
    return rpc<GestionMe>("gestion_me");
  },
  places: (city) => rpc("gestion_places", { p_city: city }),
  lists: (city) => rpc("gestion_lists", { p_city: city }),
  async save(city, place, isNew) {
    if (isNew) {
      const existing = await rpc<GestionPlace[]>("gestion_places", { p_city: city.slug });
      if (existing.some((p) => p.slug === place.slug)) throw new GestionFailure("slug_taken");
    }
    return rpc("gestion_save_place", { p_city: city.slug, p_place: place });
  },
  history: (city, slug) => rpc("gestion_place_history", { p_city: city, p_slug: slug }),
  stats: (city, from, to, bucket) => rpc("gestion_stats", { p_city: city, p_from: from, p_to: to, p_bucket: bucket }),
  people: (search, offset) => rpc("gestion_people", { p_search: search || null, p_limit: 50, p_offset: offset }),
  staff: () => rpc("gestion_staff"),
  grant: (email, city, role, organization) =>
    rpc("gestion_grant", { p_email: email, p_city: city, p_role: role, p_organization: organization || null }),
  revoke: (email, city) => rpc("gestion_revoke", { p_email: email, p_city: city }),
  importPlaces: (city, items) => rpc("gestion_import", { p_city: city.slug, p_places: items }),
  propose: (city, items, source) => rpc("gestion_propose", { p_city: city, p_places: items, p_source: source || null }),
  proposals: (city, status) => rpc("gestion_proposals", { p_city: city, p_status: status }),
  review: (city, id, accept, note, apply = true) => rpc("gestion_review", { p_id: id, p_accept: accept, p_note: note || null, p_apply: apply }),
  intakeKeys: (city) => rpc("gestion_intake_keys", { p_city: city }),
  createIntakeKey: (city, label) => rpc("gestion_intake_key_create", { p_city: city, p_label: label }),
  revokeIntakeKey: (_city, id) => rpc("gestion_intake_key_revoke", { p_id: id }),
};

// ---------------------------------------------------------------------------
// Demo: catálogo de ejemplo + cambios en localStorage
// ---------------------------------------------------------------------------
const KEY_PLACES = "mapin-gestion-demo-sitios";
const KEY_INTAKE = "mapin-gestion-demo-claves";
const KEY_HISTORY = "mapin-gestion-demo-historial";
const KEY_STAFF = "mapin-gestion-demo-equipo";
const KEY_PROPOSALS = "mapin-gestion-demo-propuestas";
export const KEY_ROLE = "mapin-gestion-demo-rol";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
const write = (key: string, v: unknown) => localStorage.setItem(key, JSON.stringify(v));

export function demoRole(): StaffRole {
  const r = typeof localStorage === "undefined" ? null : localStorage.getItem(KEY_ROLE);
  return r === "editor" || r === "lector" || r === "colaborador" ? r : "admin";
}

/** Qué cambió entre dos versiones, con los mismos nombres de campo que el historial de SQL. */
function diff(a: GestionPlace | undefined, b: GestionPlace): PlaceEdit["changes"] {
  const out: PlaceEdit["changes"] = {};
  const fields: (keyof GestionPlace)[] = [
    "name", "status", "neighborhood", "categories", "location", "summary", "description", "tip", "indoor",
    "bestWithWind", "checkInRadius", "startsAt", "endsAt", "venue", "hours", "howTo", "more", "sources",
  ];
  for (const f of fields) {
    const from = a?.[f] ?? null;
    const to = b[f] ?? null;
    if (JSON.stringify(from) !== JSON.stringify(to)) out[f] = { from, to };
  }
  return out;
}

type NewProposal = Pick<Proposal, "slug" | "data" | "isNew" | "source" | "channel" | "contactName" | "contact">;

function addDemoProposals(items: NewProposal[]) {
  const list = read<Proposal[]>(KEY_PROPOSALS, []);
  let id = list.reduce((m, p) => Math.max(m, p.id), 0);
  const by = { admin: "admin@mapin (demo)", editor: "editora@ejemplo.org (demo)", colaborador: "turismo@ejemplo.org (demo)", lector: "—" }[demoRole()];
  const at = new Date().toISOString();
  for (const it of items) {
    const { status: _s, updatedAt: _u, ...data } = it.data;
    void _s;
    void _u;
    list.unshift({ ...it, data, id: ++id, by: it.channel === "formulario" ? "—" : by, at, status: "pending", reviewedAt: null, reviewNote: null, current: null });
  }
  write(KEY_PROPOSALS, list);
}

function demoApi(catalog: Catalog): GestionApi {
  const merged = () => {
    const edits = read<Record<string, GestionPlace>>(KEY_PLACES, {});
    const base = catalog.places.map((p) => edits[p.slug] ?? p);
    const added = Object.values(edits).filter((p) => !catalog.places.some((b) => b.slug === p.slug));
    return [...base, ...added].sort((a, b) => a.name.localeCompare(b.name, "es"));
  };
  const today = todayInCeuta();
  const routes = catalog.collections.filter((c) => c.kind === "express").map((c) => c.slug);
  const city: GestionCity = { slug: catalog.city.slug, name: catalog.city.name, role: "admin", center: catalog.city.center, zoom: catalog.city.zoom };

  return {
    demo: true,
    async me() {
      const role = demoRole();
      return { email: null, superadmin: role === "admin", cities: [{ ...city, role }] };
    },
    async places() {
      return merged();
    },
    async lists() {
      return { neighborhoods: catalog.neighborhoods.map(({ slug, name }) => ({ slug, name })), categories: catalog.categories };
    },
    async save(c, place, isNew) {
      if (demoRole() !== "admin" && demoRole() !== "editor") throw new GestionFailure("forbidden");
      const bad = validatePlace(place, c.center);
      if (bad) throw new GestionFailure(bad);
      const all = merged();
      const before = all.find((p) => p.slug === place.slug);
      if (isNew && before) throw new GestionFailure("slug_taken");
      const saved: GestionPlace = { ...place, updatedAt: new Date().toISOString() };
      const edits = read<Record<string, GestionPlace>>(KEY_PLACES, {});
      edits[place.slug] = saved;
      write(KEY_PLACES, edits);
      const changes = diff(before, saved);
      if (isNew || Object.keys(changes).length) {
        const hist = read<Record<string, PlaceEdit[]>>(KEY_HISTORY, {});
        const by = demoRole() === "admin" ? "admin@mapin (demo)" : "editora@ejemplo.org (demo)";
        hist[place.slug] = [{ at: saved.updatedAt!, action: isNew ? "create" : "update", by, changes: isNew ? {} : changes }, ...(hist[place.slug] ?? [])];
        write(KEY_HISTORY, hist);
      }
      return saved;
    },
    async history(_city, slug) {
      return read<Record<string, PlaceEdit[]>>(KEY_HISTORY, {})[slug] ?? [];
    },
    async stats(_city, from, to, bucket) {
      const sim = simulate(catalog.places, routes, today);
      return computeStats(sim.activity, sim.runs, sim.views, from, to, bucket);
    },
    async people(search, offset) {
      if (demoRole() !== "admin") throw new GestionFailure("forbidden");
      const sim = simulate(catalog.places, routes, today);
      const all = demoPeople(sim.people, today);
      const q = search.trim().toLowerCase();
      const rows = q ? all.filter((p) => p.id.startsWith(q) || p.email?.includes(q)) : all;
      const accounts = Math.round(sim.people * 0.3);
      return {
        total: sim.people,
        accounts,
        anonymous: sim.people - accounts,
        consented: Math.round(sim.people * 0.55),
        matches: rows.length,
        rows: rows.slice(offset, offset + 50),
      };
    },
    async staff() {
      if (demoRole() !== "admin") throw new GestionFailure("forbidden");
      return read(KEY_STAFF, demoStaffSeed);
    },
    async grant(email, citySlug, role, organization) {
      if (demoRole() !== "admin") throw new GestionFailure("forbidden");
      if (!/^\S+@\S+\.\S+$/.test(email)) throw new GestionFailure("no_such_user");
      const list = read(KEY_STAFF, demoStaffSeed).filter((s) => !(s.email === email.toLowerCase() && s.city === citySlug));
      list.push({ email: email.toLowerCase(), city: citySlug, cityName: city.name, role, organization: organization || null, createdAt: new Date().toISOString() });
      write(KEY_STAFF, list);
    },
    async revoke(email, citySlug) {
      if (demoRole() !== "admin") throw new GestionFailure("forbidden");
      write(KEY_STAFF, read(KEY_STAFF, demoStaffSeed).filter((s) => !(s.email === email && s.city === citySlug)));
    },
    async importPlaces(c, items) {
      const role = demoRole();
      if (role !== "admin" && role !== "editor") throw new GestionFailure("forbidden");
      const all = merged();
      const docs = items.map((it) => {
        const current = all.find((p) => p.slug === it.slug);
        const doc = { ...(current ?? { ...blankPlace(it.kind ?? "fixed") }), ...it } as GestionPlace;
        const bad = validatePlace(doc, c.center);
        if (bad) throw new GestionFailure(bad);
        return { doc, isNew: !current };
      });
      for (const { doc, isNew } of docs) await this.save(c, doc, isNew);
      return { created: docs.filter((d) => d.isNew).length, updated: docs.filter((d) => !d.isNew).length };
    },
    async propose(_city, items) {
      if (demoRole() === "lector") throw new GestionFailure("forbidden");
      const slugs = new Set(merged().map((p) => p.slug));
      addDemoProposals(items.map((it) => ({ slug: it.slug!, data: it, isNew: !slugs.has(it.slug!), source: null, channel: "gestion", contactName: null, contact: null })));
      return items.length;
    },
    async proposals(_city, status) {
      const all = merged();
      return read<Proposal[]>(KEY_PROPOSALS, [])
        .filter((p) => status === "all" || p.status === "pending")
        .map((p) => ({ ...p, current: all.find((x) => x.slug === p.slug) ?? null }));
    },
    async review(c, id, accept, note, apply = true) {
      const role = demoRole();
      if (role !== "admin" && role !== "editor") throw new GestionFailure("forbidden");
      const list = read<Proposal[]>(KEY_PROPOSALS, []);
      const p = list.find((x) => x.id === id);
      if (!p || p.status !== "pending") throw new GestionFailure("not_pending");
      if (accept && apply) {
        const current = merged().find((x) => x.slug === p.slug);
        const doc = { ...(current ?? blankPlace(p.data.kind ?? "fixed")), ...p.data, slug: p.slug, ...(current ? {} : { status: "published" as const }) } as GestionPlace;
        await this.save(c, doc, !current);
      }
      p.status = accept ? "accepted" : "rejected";
      p.reviewedAt = new Date().toISOString();
      p.reviewNote = note || null;
      write(KEY_PROPOSALS, list);
    },
    async intakeKeys() {
      return read<IntakeKey[]>(KEY_INTAKE, []);
    },
    async createIntakeKey(_city, label) {
      const role = demoRole();
      if (role !== "admin" && role !== "editor") throw new GestionFailure("forbidden");
      if (label.trim().length < 2) throw new GestionFailure("label_required");
      const bytes = crypto.getRandomValues(new Uint8Array(24));
      const key = "mapin_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
      const list = read<IntakeKey[]>(KEY_INTAKE, []);
      list.unshift({ id: Date.now(), label: label.trim().slice(0, 80), prefix: key.slice(0, 12), createdAt: new Date().toISOString(), lastUsedAt: null, today: 0 });
      write(KEY_INTAKE, list);
      return key;
    },
    async revokeIntakeKey(_city, id) {
      write(KEY_INTAKE, read<IntakeKey[]>(KEY_INTAKE, []).filter((k) => k.id !== id));
    },
  };
}

/** Borra los cambios de prueba del modo demo. */
export function resetDemo() {
  for (const k of [KEY_PLACES, KEY_HISTORY, KEY_STAFF, KEY_PROPOSALS, KEY_INTAKE]) localStorage.removeItem(k);
}

export function gestionApi(catalog: Catalog): GestionApi {
  return isDemo ? demoApi(catalog) : supabaseApi;
}
