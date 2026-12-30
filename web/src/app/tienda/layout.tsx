import type { Metadata, Viewport } from "next";
import { fontVariables } from "../fonts";
import "../globals.css";

// Mini web para las tiendas adheridas. Privada: se entra con el QR de acceso de cada tienda.
export const metadata: Metadata = {
  title: "Mapin para tiendas",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#293241", width: "device-width", initialScale: 1 };

export default function TiendaLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${fontVariables} h-full antialiased`}>
      <body className="min-h-full bg-menta/50 font-sans text-noche">{children}</body>
    </html>
  );
}
