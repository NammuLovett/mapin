import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { getCatalog } from "@/lib/catalog";
import { isDemo } from "@/lib/env";
import { DEMO_TOKEN } from "@/lib/store/demo-store";
import { AppT } from "@/i18n/app-t";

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
    <main className="flex flex-col gap-4 px-5 pt-6 pb-10 lg:mx-auto lg:w-full lg:max-w-6xl lg:px-10">
      <h1 className="text-[36px] leading-tight font-black text-noche">
        <AppT s="qr" k="demoTitle" />
      </h1>
      <p className="max-w-[60ch] text-[15px] text-gris">
        <AppT s="qr" k="demoLead" />
      </p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {items.map(({ p, path, svg }) => (
          <li key={p.slug} className="rounded-xl bg-menta p-3">
            <div className="aspect-square" dangerouslySetInnerHTML={{ __html: svg }} />
            <Link href={path} className="mt-2 block text-sm font-bold text-marca-texto underline">
              {p.name}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
