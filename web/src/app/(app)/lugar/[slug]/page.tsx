import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckInButton } from "@/components/check-in-button";
import { getCatalog, placeBySlug } from "@/lib/catalog";

export async function generateStaticParams() {
  const catalog = await getCatalog("ceuta");
  return catalog.places.map((p) => ({ slug: p.slug }));
}

export default async function LugarPage({ params }: PageProps<"/lugar/[slug]">) {
  const { slug } = await params;
  const catalog = await getCatalog("ceuta");
  const place = placeBySlug(catalog, slug);
  if (!place) notFound();
  const hood = catalog.neighborhoods.find((n) => n.slug === place.neighborhood);
  const inCollection = catalog.collections.find((c) => c.kind === "neighborhood" && c.places.includes(place.slug));
  const categories = place.categories.map((c) => catalog.categories.find((x) => x.slug === c)?.name ?? c);

  return (
    <main className="flex flex-col">
      <header className="bg-cartel relative px-5 pt-4 pb-8 text-tinta">
        <div className="-mx-5 -mt-4 mb-2">
        </div>
        <Link
          href={`/mapa?lugar=${place.slug}`}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full pr-3 font-bold underline"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m15 5-7 7 7 7" />
          </svg>
          Mapa
        </Link>
        <p className="mt-6 font-hand text-2xl text-rosa-texto">{hood?.name ?? catalog.city.name}</p>
        <h1 className="slab mt-1 text-[clamp(2.6rem,12vw,3.5rem)]">{place.name}</h1>
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Categorías">
          {categories.map((c) => (
            <li key={c} className="rounded-full bg-papel/15 px-3 py-1 text-[14px] font-semibold">
              {c}
            </li>
          ))}
        </ul>
      </header>

      <div className="flex flex-col gap-5 px-5 pt-6">
        <p className="text-[19px] leading-relaxed">{place.summary}</p>
        {place.description && <p className="text-[17px] leading-relaxed text-niebla">{place.description}</p>}
        {inCollection && (
          <p className="text-[16px]">
            Cuenta para completar <strong>{inCollection.name}</strong>.
          </p>
        )}
        {place.tip && (
          <aside aria-label="Consejo local" className="rounded-[18px] bg-cartel px-5 py-4">
            <p className="font-hand text-[22px] leading-snug">«{place.tip.text}»</p>
            <p className="mt-2 text-[14px] font-semibold">{place.tip.author}</p>
          </aside>
        )}
        <div className="flex flex-col gap-2.5">
          <CheckInButton place={place} label="¡Estoy aquí!" />
          {place.location && (
            <a
              className="btn-outline text-tinta"
              href={`https://www.google.com/maps/dir/?api=1&destination=${place.location.lat},${place.location.lng}`}
              target="_blank"
              rel="noreferrer"
            >
              Cómo llegar
            </a>
          )}
        </div>
        <p className="text-center text-[14px] text-niebla">Sin cuenta: tu cartilla se guarda en este móvil.</p>
      </div>
    </main>
  );
}
