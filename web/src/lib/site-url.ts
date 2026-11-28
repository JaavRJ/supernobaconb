import { BASE_PATH, withBasePath } from "@/lib/base-path";

/**
 * Origen público del sitio (sin el `basePath`).
 * Orden: `NEXT_PUBLIC_SITE_URL` (dominio propio) → `VERCEL_PROJECT_PRODUCTION_URL` (dominio de producción en
 * Vercel, viene sin protocolo) → `http://localhost:3000`.
 */
export function getSiteUrl(): URL {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return new URL(/^https?:\/\//.test(explicit) ? explicit : `https://${explicit}`);
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return new URL(`https://${vercel}`);
  return new URL("http://localhost:3000");
}

/**
 * Base de las URLs del sitio: origen + `/@supernoba`. Es el `metadataBase`: Next le une las rutas relativas
 * ("/musica/rulos" → ".../@supernoba/musica/rulos").
 */
export function getSiteBaseUrl(): URL {
  return new URL(BASE_PATH, getSiteUrl());
}

/** URL absoluta de una ruta del sitio o de una imagen (las que ya son absolutas se respetan); añade el `basePath` */
export function absoluteUrl(path: string): string {
  return new URL(withBasePath(path), getSiteUrl()).toString();
}
