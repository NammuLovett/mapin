import type { Metadata, Viewport } from "next";
import { BottomNav, SideNav } from "@/components/app-nav";
import { CelebrationOverlay } from "@/components/celebration";
import { PassportProvider } from "@/components/passport-provider";
import { getCatalog } from "@/lib/catalog";
import { AppT, LangSync } from "@/i18n/app-t";
import { fontVariables } from "../fonts";
import "../globals.css";


export const metadata: Metadata = {
  title: { default: "Mapin Ceuta · Tu ciudad, completada", template: "%s · Mapin Ceuta" },
  description: "El mapa ilustrado hecho por gente de aquí que se va completando al visitarlo.",
  applicationName: "Mapin",
  appleWebApp: { capable: true, title: "Mapin", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#00AC8D",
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
          <a href="#contenido" className="sr-only z-50 rounded-md bg-noche px-4 py-3 font-bold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
            <AppT s="nav" k="skip" />
          </a>
          <LangSync />
          <SideNav />
          <div id="contenido" tabIndex={-1} className="flex min-h-dvh flex-col pb-20 outline-none lg:ml-64 lg:bg-menta/50 lg:pb-0">
            {catalog.outdated && (
              <p role="status" className="bg-noche px-5 py-2.5 text-[14px] leading-snug font-semibold text-white">
                <AppT s="catalog" k="outdated" />
              </p>
            )}
            {children}
          </div>
          <BottomNav />
          <CelebrationOverlay />
        </PassportProvider>
      </body>
    </html>
  );
}
