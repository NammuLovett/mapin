import type { Metadata, Viewport } from "next";
import { fontVariables } from "../fonts";
import "../globals.css";

// Entrada externa: cualquiera (oficina de turismo, una asociación, un vecino) propone un evento o un sitio.
// Lo propuesto no sale en el mapa: cae en «Propuestas» de la gestión y lo revisa la ciudad.
export const metadata: Metadata = {
  title: "Propón un evento o un sitio · Mapin",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#293241", width: "device-width", initialScale: 1 };

export default function ProponerLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${fontVariables} h-full antialiased`}>
      <body className="min-h-full bg-menta/50 font-sans text-noche">{children}</body>
    </html>
  );
}
