import type { MetadataRoute } from "next";
import { BASE_PATH } from "@/lib/base-path";
import { absoluteUrl } from "@/lib/site-url";

// Con basePath este archivo se sirve en /@supernoba/robots.txt, que los buscadores no leen:
// el robots.txt que cuenta es el de la raíz del dominio y debe repetir estas reglas.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [`${BASE_PATH}/admin`, `${BASE_PATH}/api`, `${BASE_PATH}/0618am`],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
