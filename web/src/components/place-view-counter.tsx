"use client";

import { useEffect } from "react";
import { recordPlaceView } from "@/lib/account";

/** Suma una visita a la ficha en un contador anónimo (sin usuario). No pinta nada. */
export function PlaceViewCounter({ slug }: { slug: string }) {
  useEffect(() => {
    void recordPlaceView(slug);
  }, [slug]);
  return null;
}
