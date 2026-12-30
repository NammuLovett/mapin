"use client";

import Image from "next/image";
import { AppT } from "@/i18n/app-t";
import type { Photo } from "@/lib/types";
import { usePassport } from "./passport-provider";

/** Foto de la ficha con su crédito siempre visible. El texto alternativo sigue el idioma de la app. */
export function PlacePhoto({ slug, photo }: { slug: string; photo: Photo }) {
  const { catalog } = usePassport();
  const alt = catalog.places.find((p) => p.slug === slug)?.photo?.alt ?? photo.alt;
  return (
    <figure className="flex flex-col gap-2">
      <Image
        src={photo.src}
        alt={alt}
        width={960}
        height={640}
        sizes="(min-width: 1024px) 600px, 100vw"
        quality={70}
        priority
        className="aspect-[3/2] w-full rounded-xl object-cover"
      />
      <figcaption className="text-[13px] leading-snug text-gris">
        <AppT s="place" k="photo" />:{" "}
        <a href={photo.sourceUrl} target="_blank" rel="noreferrer" className="underline">
          {photo.author}
        </a>{" "}
        ·{" "}
        <a href={photo.licenseUrl} target="_blank" rel="noreferrer license" className="underline">
          {photo.license}
        </a>{" "}
        · Wikimedia Commons
      </figcaption>
    </figure>
  );
}
