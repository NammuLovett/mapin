import type { Metadata } from "next";
import Link from "next/link";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = { title: "404 · Mapin" };

export default function GlobalNotFound() {
  return (
    <html lang="es" className={fontVariables}>
      <body className="grid min-h-dvh place-items-center bg-papel text-tinta p-6 font-sans">
        <main className="flex max-w-md flex-col items-center gap-4 text-center">
          <h1 className="display text-5xl">Este sitio no está en el mapa</h1>
          <p lang="en" className="text-niebla">
            This place isn&apos;t on the map.
          </p>
          <Link href="/" className="btn-primary">
            Mapin
          </Link>
        </main>
      </body>
    </html>
  );
}
