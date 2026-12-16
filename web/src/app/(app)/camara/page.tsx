import { CamaraScreen } from "@/components/camara/camara-screen";

// Demo para enseñar en reuniones: no se indexa ni sale en el menú.
export const metadata = { title: "Demo Comercio + sellos", robots: { index: false, follow: false } };

export default function CamaraPage() {
  return <CamaraScreen />;
}
