import { ProponerClient } from "@/components/proponer/proponer-client";
import { getCatalog } from "@/lib/catalog";

export default async function ProponerPage() {
  const { city } = await getCatalog("ceuta");
  return <ProponerClient city={{ slug: city.slug, name: city.name, center: city.center, zoom: city.zoom }} />;
}
