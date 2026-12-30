import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckInButton } from "@/components/check-in-button";
import { PlaceVisits } from "@/components/place-visits";
import { EventFacts } from "@/components/events-week";
import { PlacePhoto } from "@/components/place-photo";
import { PlaceViewCounter } from "@/components/place-view-counter";
import { ShopPerk } from "@/components/shop-perk";
import { AppT } from "@/i18n/app-t";
import { CatalogT, CategoryT } from "@/components/catalog-t";
import { getCatalog, placeBySlug } from "@/lib/catalog";

export async function generateStaticParams() {
  const catalog = await getCatalog("ceuta");
  return catalog.places.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/lugar/[slug]">) {
  const { slug } = await params;
  const place = placeBySlug(await getCatalog("ceuta"), slug);
  return place ? { title: place.name, description: place.summary } : {};
}

export default async function LugarPage({ params }: PageProps<"/lugar/[slug]">) {
  const { slug } = await params;
  const catalog = await getCatalog("ceuta");
  const place = placeBySlug(catalog, slug);
  if (!place) notFound();
  const hood = catalog.neighborhoods.find((n) => n.slug === place.neighborhood);
  const inCollection = catalog.collections.find((c) => c.kind === "neighborhood" && c.places.includes(place.slug));
  const categories = place.categories.map((c) => ({ slug: c, name: catalog.categories.find((x) => x.slug === c)?.name ?? c }));

  return (
    <main className="flex flex-col lg:mx-auto lg:w-full lg:max-w-5xl lg:px-10 lg:py-10">
      <PlaceViewCounter slug={place.slug} />
      <header className="relative bg-menta px-5 pt-4 pb-8 text-noche lg:rounded-2xl lg:px-10 lg:pb-10">
        <Link
          href={`/mapa?lugar=${place.slug}`}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full pr-3 font-bold underline"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m15 5-7 7 7 7" />
          </svg>
          <AppT s="place" k="back" />
        </Link>
        <p className="mt-6 text-[17px] font-bold text-marca-texto"><CatalogT slug={place.slug} field="hood" fallback={hood?.name ?? catalog.city.name} /></p>
        <h1 className="slab mt-1 text-[clamp(2.6rem,12vw,3.5rem)]">{place.name}</h1>
        <ul className="mt-4 flex flex-wrap gap-2">
          {categories.map((c) => (
            <li key={c.slug} className="rounded-md bg-white px-3 py-1 text-[14px] font-semibold">
              <CategoryT slug={c.slug} fallback={c.name} />
            </li>
          ))}
        </ul>
      </header>

      <div className="flex flex-col gap-5 px-5 pt-6 lg:grid lg:grid-cols-[1fr_340px] lg:items-start lg:gap-10 lg:px-0 lg:pt-8">
        <div className="flex flex-col gap-5">
        {place.photo && <PlacePhoto slug={place.slug} photo={place.photo} />}
        <p className="text-[19px] leading-relaxed"><CatalogT slug={place.slug} field="summary" fallback={place.summary} /></p>
        <EventFacts place={place} />
        <ShopPerk place={place} />
        {place.description && <p className="text-[17px] leading-relaxed text-gris"><CatalogT slug={place.slug} field="description" fallback={place.description} /></p>}
        {place.more && (
          <details className="group rounded-xl border border-gris-claro px-5 py-1">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-bold text-marca-texto [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden"><AppT s="place" k="more" /></span>
              <span className="hidden group-open:inline"><AppT s="place" k="less" /></span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <div className="flex flex-col gap-3 pt-1 pb-4 text-[17px] leading-relaxed">
              <CatalogT slug={place.slug} field="more" fallback={place.more} />
            </div>
          </details>
        )}
        {inCollection && (
          <p className="text-[16px]">
            <AppT s="place" k="counts" /> <strong><CatalogT slug={place.slug} field="collection" fallback={inCollection.name} /></strong>.
          </p>
        )}
        {place.tip && (
          <aside className="rounded-xl bg-menta px-5 py-4">
            <h2 className="mb-1 text-[14px] font-bold text-marca-texto">
              <AppT s="place" k="tip" />
            </h2>
            <p className="text-[19px] leading-snug italic">«<CatalogT slug={place.slug} field="tip" fallback={place.tip.text} />»</p>
            <p className="mt-2 text-[14px] font-semibold">{place.tip.author}</p>
          </aside>
        )}
        {place.howTo && (
          <section>
            <h2 className="mb-1 text-[17px] font-bold"><AppT s="place" k="howTo" /></h2>
            <p className="text-[17px] leading-relaxed"><CatalogT slug={place.slug} field="howTo" fallback={place.howTo} /></p>
          </section>
        )}
        {(place.sources ?? []).length > 0 && (
          <section className="border-t border-gris-claro pt-4">
            <h2 className="mb-1.5 text-[14px] font-bold text-gris"><AppT s="place" k="sources" /></h2>
            <ul className="flex flex-col gap-1 text-[14px] text-gris">
              {place.sources.map((src) => (
                <li key={src.url}>
                  <a href={src.url} target="_blank" rel="noreferrer" className="underline">
                    {src.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        </div>
        <div className="flex flex-col gap-2.5 lg:sticky lg:top-10 lg:rounded-2xl lg:bg-white lg:p-6 lg:shadow-[0_12px_40px_-24px_rgb(41_50_65/0.5)]">
          <CheckInButton place={place} />
          <PlaceVisits place={place} />
          {place.location && (
            <a
              className="btn-outline"
              href={`https://www.google.com/maps/dir/?api=1&destination=${place.location.lat},${place.location.lng}`}
              target="_blank"
              rel="noreferrer"
            >
              <AppT s="place" k="directions" />
            </a>
          )}
          <p className="text-center text-[14px] text-gris"><AppT s="place" k="device" /></p>
        </div>
      </div>
    </main>
  );
}
