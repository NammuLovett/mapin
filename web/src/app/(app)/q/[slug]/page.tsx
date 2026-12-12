import { Suspense } from "react";
import { QrCheckIn } from "@/components/qr-check-in";
import { getCatalog } from "@/lib/catalog";

export const metadata = { title: "Sellar con QR", robots: { index: false } };

export async function generateStaticParams() {
  const catalog = await getCatalog("ceuta");
  return catalog.places.map((p) => ({ slug: p.slug }));
}

/** Destino del QR físico de cada lugar: /q/<lugar>?t=<token>. */
export default async function QrPage({ params }: PageProps<"/q/[slug]">) {
  const { slug } = await params;
  return (
    <Suspense fallback={<p className="p-6 font-hand text-2xl">Leyendo el sello…</p>}>
      <QrCheckIn slug={slug} />
    </Suspense>
  );
}
