import type { NextConfig } from "next";
import { BASE_PATH } from "./src/lib/base-path";

const PRESS_KIT_FILES = [
  "./src/lib/book/fonts/**",
  "./public/brand/estrella.jpg",
  "./public/fotos/*",
  "./public/musica/*",
];

const nextConfig: NextConfig = {
  // Todo el sitio vive bajo /@supernoba; la raíz del dominio es de otro proyecto (multi-zona).
  // Se usa basePath y no una carpeta app/@supernoba porque en app/ las carpetas con @ son rutas paralelas.
  basePath: BASE_PATH,
  // La raíz del repo tiene otro package-lock.json (el sitio viejo); fijamos web/ como raíz.
  turbopack: { root: __dirname },
  outputFileTracingRoot: __dirname,
  // El PDF de cada parte lee sus fuentes del disco en el servidor
  outputFileTracingIncludes: {
    "/libros/[libro]/leer/[parte]/pdf": ["./src/lib/book/fonts/**"],
    // El kit de prensa lee fuentes e imágenes del disco; Sobre mí lo genera para mostrar su tamaño
    "/prensa/[archivo]": PRESS_KIT_FILES,
    "/sobre-mi": [...PRESS_KIT_FILES, "./public/prensa/*.zip"],
    // Audios cifrados (canciones y señales de /frecuencias): se leen del disco con fs
    "/api/audio/ticket": ["./private/audio/*.bin", "./private/frecuencias/senal-*.bin"],
    "/api/audio/trozo/[ticket]/[n]": ["./private/audio/*.bin", "./private/frecuencias/senal-*.bin"],
    "/api/frecuencias/pieza/[pieza]": ["./private/frecuencias/pieza-*.bin"],
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com", pathname: "/dgrhyyuef/**" },
      { protocol: "https", hostname: "i.ytimg.com", pathname: "/vi/**" },
    ],
  },
  // Con basePath: false, source y destination se escriben completos (sin el prefijo automático).
  async redirects() {
    // URLs del sitio viejo (sin prefijo) → su lugar bajo /@supernoba, permanentes
    const oldPaths = [
      "/musica",
      "/musica/:slug",
      "/libros/:path*",
      "/proceso/:path*",
      "/videos",
      "/tienda",
      "/sobre-mi",
      "/0618am/:path*",
      "/admin/:path*",
      "/sitemap.xml",
      "/og",
    ].map((source) => ({
      source,
      destination: `${BASE_PATH}${source}`,
      basePath: false as const,
      permanent: true,
    }));
    // /parte1 … /parte4 viven en el lector; van directo, sin redirección doble
    const parts = [1, 2, 3, 4].map((n) => ({
      source: `/parte${n}`,
      destination: `${BASE_PATH}/libros/bduem/leer/parte-${n}`,
      basePath: false as const,
      permanent: true,
    }));
    return [...oldPaths, ...parts];
  },
};

export default nextConfig;
