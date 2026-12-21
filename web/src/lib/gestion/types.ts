import type { Place } from "@/lib/types";

/**
 * Vista de gestión. Mismos nombres que las funciones gestion_* de
 * supabase/migrations/20261217230000_gestion.sql.
 */

/** admin: Admin Mapin (todas las ciudades). editor: edita su ciudad. lector: solo mira. */
/** colaborador: alguien de fuera (oficina de turismo…) que solo propone; un editor acepta o rechaza. */
export type StaffRole = "admin" | "editor" | "lector" | "colaborador";

export interface GestionCity {
  slug: string;
  name: string;
  role: StaffRole;
  center: [number, number];
  zoom: number;
}

export interface GestionMe {
  email: string | null;
  superadmin: boolean;
  cities: GestionCity[];
}

/** Sitio o evento tal como lo edita la gestión: el Place del catálogo con su estado y fecha de cambio. */
export type GestionPlace = Place & { updatedAt?: string | null };

export interface PlaceEdit {
  at: string;
  action: "create" | "update";
  by: string;
  changes: Record<string, { from: unknown; to: unknown }>;
}

export type Bucket = "day" | "week" | "month";

/** null = casilla con menos de k personas: no se enseña. */
export type Cell = number | null;

export interface GestionStats {
  k: number;
  from: string;
  to: string;
  bucket: Bucket;
  totals: {
    people: Cell;
    visits: Cell;
    returning: Cell;
    views: number;
    routesStarted: Cell;
    routesFinished: Cell;
  };
  series: { key: string; people: Cell; visits: Cell }[];
  places: { slug: string; people: Cell; visits: Cell }[];
  neighborhoods: { slug: string; people: Cell; visits: Cell }[];
  weekdays: { key: string; people: Cell }[];
  dayparts: { key: string; people: Cell }[];
  views: { slug: string; views: number }[];
  visitorTypes: { key: string; people: number }[];
  countries: { key: string; people: number }[];
  ages: { key: string; people: number }[];
}

export interface Person {
  id: string;
  email: string | null;
  anonymous: boolean;
  createdAt: string;
  lastSeen: string | null;
  stamps: number;
  consent: boolean;
}

export interface PeoplePage {
  total: number;
  accounts: number;
  anonymous: number;
  consented: number;
  matches: number;
  rows: Person[];
}

export interface StaffMember {
  email: string;
  city: string;
  cityName: string;
  role: Exclude<StaffRole, "admin">;
  organization: string | null;
  createdAt: string;
}

export interface Proposal {
  id: number;
  slug: string;
  /** Solo los campos propuestos. */
  data: Partial<GestionPlace>;
  isNew: boolean;
  source: string | null;
  by: string;
  at: string;
  status: "pending" | "accepted" | "rejected";
  reviewedAt: string | null;
  reviewNote: string | null;
  channel: "gestion" | "formulario" | "api";
  contactName: string | null;
  contact: string | null;
  /** El sitio tal como está ahora (null si es nuevo). */
  current: GestionPlace | null;
}

/** Lo que manda el formulario público. */
export interface PublicProposal {
  kind: "event" | "fixed";
  name: string;
  startsAt: string | null;
  endsAt: string | null;
  venue: string | null;
  hours: string | null;
  summary: string | null;
  description: string | null;
  location: { lat: number; lng: number } | null;
  sourceUrl: string | null;
}

/** Clave de la entrada automática (API). La clave entera solo se ve al crearla. */
export interface IntakeKey {
  id: number;
  label: string;
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
  /** Propuestas que han entrado con ella en las últimas 24 h. */
  today: number;
}
