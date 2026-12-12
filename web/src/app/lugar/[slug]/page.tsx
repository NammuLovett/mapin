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
    <main className="flex flex-col gap-4 px-4 pt-4">
      <Link href={`/mapa?lugar=${place.slug}`} className="chip w-fit">
        ← Mapa
      </Link>
      <div
        className="card grid h-44 place-items-center font-hand text-2xl"
        style={{ background: hood?.color ?? "#FFF1C9" }}
        aria-hidden="true"
      >
        {place.name}
      </div>
      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <span key={c} className="chip">
            {c}
          </span>
        ))}
        {inCollection && <span className="chip bg-sun">Barrio {inCollection.name}</span>}
      </div>
      <h1 className="text-3xl font-extrabold leading-tight">{place.name}</h1>
      <p className="text-lg">{place.summary}</p>
      {place.description && <p className="text-muted">{place.description}</p>}
      {place.tip && (
        <aside className="card bg-sand p-4">
          <p className="text-xs font-bold uppercase text-pine">Consejo local</p>
          <p className="mt-1 font-hand text-xl">{place.tip.text}</p>
          <p className="mt-1 text-xs text-muted">— {place.tip.author}</p>
        </aside>
      )}
      {place.location && (
        <a
          className="btn-ghost"
          href={`https://www.google.com/maps/dir/?api=1&destination=${place.location.lat},${place.location.lng}`}
          target="_blank"
          rel="noreferrer"
        >
          Cómo llegar
        </a>
      )}
      <CheckInButton place={place} label="Hacer check-in" />
      <p className="text-center text-xs text-muted">Sin cuenta: tu cartilla se guarda en este móvil.</p>
    </main>
  );
}
