import type { Metadata, Viewport } from "next";
import { fontVariables } from "../fonts";
import "../globals.css";

export const metadata: Metadata = {
  title: "Ahora en Ceuta · Mapin",
  description: "Pantalla para oficinas de turismo y recepciones: tiempo, mar, eventos y propuestas del día en Ceuta.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#293241", width: "device-width", initialScale: 1 };

/**
 * Pantalla de tele (1920×1080 de referencia). Todo se mide en rem y la raíz escala con la ventana,
 * así que se ve igual en una tele de 1366×768 o de 4K. En vertical (móvil) se apila y escala con el ancho.
 */
export default function ScreenLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${fontVariables} antialiased`} data-pantalla>
      <body className="font-sans">{children}</body>
    </html>
  );
}
