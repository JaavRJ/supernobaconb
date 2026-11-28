/**
 * URL pública del sitio, de la que salen `metadataBase`, el sitemap, robots y los datos estructurados.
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

/** URL absoluta de una ruta del sitio o de una imagen (las que ya son absolutas se respetan) */
export function absoluteUrl(path: string): string {
  return new URL(path, getSiteUrl()).toString();
}
