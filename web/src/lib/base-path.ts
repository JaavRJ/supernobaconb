/**
 * Prefijo bajo el que vive todo el sitio (`basePath` de Next). `next.config.ts` lee esta misma constante.
 * `next/link`, `useRouter` y `redirect` lo añaden solos; lo demás (img, audio, CSS, fetch, `next/image`
 * con archivos de `public/`) pasa por `withBasePath`.
 */
export const BASE_PATH = "/@supernoba";

/**
 * Antepone el `basePath` a una ruta absoluta del sitio. Deja intactas las URLs completas (`https://…`),
 * las relativas, los `data:`/`blob:` y las rutas que ya lo traen, así que se puede aplicar dos veces sin daño.
 */
export function withBasePath(path: string): string;
export function withBasePath(path: string | undefined): string | undefined;
export function withBasePath(path: string | undefined): string | undefined {
  if (!path || !path.startsWith("/") || path.startsWith("//")) return path;
  if (path === "/") return BASE_PATH;
  if (path === BASE_PATH || /^\/@supernoba[/?#]/.test(path)) return path;
  return `${BASE_PATH}${path}`;
}
