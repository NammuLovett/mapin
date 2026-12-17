import type { Place } from "@/lib/types";

/**
 * Vista de gestión. Mismos nombres que las funciones gestion_* de
 * supabase/migrations/20261217230000_gestion.sql.
 */

/** admin: Admin Mapin (todas las ciudades). editor: edita su ciudad. lector: solo mira. */
export type StaffRole = "admin" | "editor" | "lector";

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
