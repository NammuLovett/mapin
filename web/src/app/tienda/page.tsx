import { ShopDeskScreen } from "@/components/shop-desk-screen";
import { getCatalog } from "@/lib/catalog";

export default async function TiendaPage() {
  const catalog = await getCatalog("ceuta");
  const shops = catalog.places.filter((p) => p.kind === "shop" && p.shop);
  return <ShopDeskScreen shops={shops} />;
}
