import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mapin Ceuta",
    short_name: "Mapin",
    description: "Tu ciudad, completada.",
    start_url: "/mapa",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#00AC8D",
    lang: "es",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
