import type { Metadata, Viewport } from "next";
import { fontVariables } from "../fonts";
import "../globals.css";

// Vista de gestión (backoffice) para Mapin y las instituciones. Privada: entra quien tenga rol.
export const metadata: Metadata = {
  title: "Mapin · Gestión",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#00AC8D", width: "device-width", initialScale: 1 };

export default function GestionLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${fontVariables} h-full antialiased`}>
      <body className="min-h-full font-sans text-noche">{children}</body>
    </html>
  );
}
