import type { Metadata } from "next";
import { site } from "@/content/site";
import { absoluteUrl } from "@/lib/site-url";
import { OG_ALT, OG_PATH, OG_SIZE } from "./og";

interface PageMetadataInput {
  /** Título de la página (el layout le añade " · Supernoba") */
  title: string;
  description?: string;
  /** Ruta canónica, p. ej. "/musica/rulos" */
  path: string;
  /** Portada o foto de la página; sin ella se usa la imagen generada del sitio */
  image?: { url: string; alt: string };
  /** El título ya es completo y no lleva la plantilla */
  absoluteTitle?: boolean;
  type?: "website" | "article" | "book" | "music.song";
}

/**
 * Metadatos de una página: título, descripción, URL canónica y vista previa (Open Graph y Twitter).
 * Open Graph de una página reemplaza al del layout en bloque, por eso aquí va completo.
 * Sin `image` usa la imagen generada del sitio (`/og`).
 */
export function pageMetadata({ title, description, path, image, absoluteTitle, type = "website" }: PageMetadataInput): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} · ${site.name}`;
  // Absoluta y con el basePath: unir "/" al metadataBase dejaría una barra final en la portada
  const url = absoluteUrl(path);
  const images = [image ?? { url: OG_PATH, alt: OG_ALT, ...OG_SIZE }];
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type,
      siteName: site.name,
      locale: "es_MX",
      url,
      title: fullTitle,
      description,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images,
    },
  };
}
