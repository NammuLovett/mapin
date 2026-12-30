import type { NextConfig } from "next";

// Cabeceras de seguridad. Sin CSP estricta todavía: Next inyecta scripts en línea y MapLibre usa
// workers y blobs; se añadirá con nonces cuando haya dominio propio.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(self), geolocation=(self), microphone=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Páginas retiradas en la v2: se mandan al mapa en vez de dar un 404.
  async redirects() {
    return [
      { source: "/planes", destination: "/mapa", permanent: true },
      { source: "/consejos", destination: "/mapa", permanent: true },
      // Desde el 13-12-2026 se sella solo por GPS: un QR o enlace antiguo abre la ficha del lugar.
      { source: "/q/:slug", destination: "/lugar/:slug", permanent: true },
      { source: "/demo/qr", destination: "/mapa", permanent: true },
    ];
  },
  cacheComponents: true,
  images: { qualities: [50, 60, 65, 70, 75] },
  partialPrefetching: true,
  // Hay dos layouts raíz (app y web pública por idioma): 404 común.
  experimental: { globalNotFound: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
