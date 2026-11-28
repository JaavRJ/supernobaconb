import type { MetadataRoute } from "next";
import { site } from "@/content/site";

// Colores del tema radiante (--era-bg y --era-accent de tokens.css)
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.name,
    short_name: site.name,
    description: site.description,
    lang: "es",
    start_url: "/",
    display: "standalone",
    background_color: "#070b18",
    theme_color: "#070b18",
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
