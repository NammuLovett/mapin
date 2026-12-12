import type { Metadata, Viewport } from "next";
import { BottomNav } from "@/components/bottom-nav";
import { CelebrationOverlay } from "@/components/celebration";
import { PassportProvider } from "@/components/passport-provider";
import { getCatalog } from "@/lib/catalog";
import { fontVariables } from "../fonts";
import "../globals.css";


export const metadata: Metadata = {
  title: "Mapin Ceuta · Tu ciudad, completada",
  description: "El mapa ilustrado hecho por gente de aquí que se va completando al visitarlo.",
  applicationName: "Mapin",
  appleWebApp: { capable: true, title: "Mapin", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#FFF8EC",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const catalog = await getCatalog("ceuta");
  return (
    <html lang="es" className={`${fontVariables} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <PassportProvider catalog={catalog}>
          <div className="mx-auto flex min-h-dvh max-w-md flex-col pb-24">{children}</div>
          <BottomNav />
          <CelebrationOverlay />
        </PassportProvider>
      </body>
    </html>
  );
}
