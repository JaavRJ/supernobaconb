import type { MetadataRoute } from "next";
import { BASE_PATH, withBasePath } from "@/lib/base-path";
import { site } from "@/content/site";

// Colores del tema radiante (--era-bg y --era-accent de tokens.css)
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.name,
    short_name: site.name,
    description: site.description,
    lang: "es",
    start_url: BASE_PATH,
    scope: `${BASE_PATH}/`,
    display: "standalone",
    background_color: "#070b18",
    theme_color: "#070b18",
    icons: [
      { src: withBasePath("/icon.png"), sizes: "512x512", type: "image/png" },
      { src: withBasePath("/apple-icon.png"), sizes: "180x180", type: "image/png" },
    ],
  };
}
