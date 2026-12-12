import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { getCatalog } from "@/lib/catalog";
import { isDemo } from "@/lib/env";
import { DEMO_TOKEN } from "@/lib/store/demo-store";

export const metadata = { title: "QR de prueba" };

/** Solo en modo demo: los carteles QR de cada lugar, para probar el flujo con el móvil. */
export default async function DemoQrPage() {
  if (!isDemo) notFound();
  const catalog = await getCatalog("ceuta");
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const items = await Promise.all(
    catalog.places
      .filter((p) => p.location)
      .map(async (p) => {
        const path = `/q/${p.slug}?t=${DEMO_TOKEN}`;
        const svg = await QRCode.toString(base + path, { type: "svg", margin: 1 });
        return { p, path, svg };
      }),
  );
  return (
    <main className="flex flex-col gap-4 px-5 pt-6">
      <h1 className="slab text-[40px]">QR de prueba</h1>
      <p className="text-sm text-niebla">
        Escanea uno con el móvil (o pulsa el enlace) para simular que estás en el sitio. En producción cada cartel
        lleva un token secreto distinto.
      </p>
      <ul className="grid grid-cols-2 gap-3">
        {items.map(({ p, path, svg }) => (
          <li key={p.slug} className="rounded-[18px] bg-cartel-claro p-3">
            <div className="aspect-square" dangerouslySetInnerHTML={{ __html: svg }} />
            <Link href={path} className="mt-2 block text-sm font-bold text-tinta underline">
              {p.name}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
