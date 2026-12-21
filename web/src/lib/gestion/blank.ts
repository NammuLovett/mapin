import type { PlaceKind } from "@/lib/types";
import type { GestionPlace } from "./types";

/** Sitio o evento vacío para el botón «Nuevo». Nace en borrador. */
export function blankPlace(kind: PlaceKind): GestionPlace {
  return {
    slug: "",
    kind,
    status: "pending",
    name: "",
    neighborhood: null,
    categories: kind === "event" ? ["evento"] : [],
    location: null,
    summary: "",
    description: "",
    tip: null,
    indoor: false,
    bestWithWind: null,
    checkInRadius: 80,
    startsAt: null,
    endsAt: null,
    venue: null,
    hours: null,
    photo: null,
    howTo: null,
    more: null,
    sources: [],
    shop: null,
  };
}

