import { site } from "@/content/site";
import { absoluteUrl } from "@/lib/site-url";
import type { Work } from "@/types/content";

const CONTEXT = "https://schema.org";

/** El artista: nombre del escenario, nombre real y sus redes */
export function personSchema(extra: { image?: string; description?: string } = {}): Record<string, unknown> {
  return {
    "@context": CONTEXT,
    "@type": "Person",
    name: site.name,
    alternateName: ["Jabi", "noba"],
    url: absoluteUrl("/"),
    ...(extra.description ? { description: extra.description } : {}),
    ...(extra.image ? { image: absoluteUrl(extra.image) } : {}),
    sameAs: [site.instagram.url, site.tiktok.url, ...site.social.map((s) => s.href)],
  };
}

function byArtist() {
  return { "@type": "MusicGroup", name: site.name, url: absoluteUrl("/") };
}

/** Un sencillo (o EP/álbum): `MusicRecording` o `MusicAlbum` con su portada y fecha */
export function musicSchema(work: Work): Record<string, unknown> {
  const isAlbum = work.type === "ep" || work.type === "album";
  return {
    "@context": CONTEXT,
    "@type": isAlbum ? "MusicAlbum" : "MusicRecording",
    name: work.title,
    url: absoluteUrl(work.href),
    ...(work.summary ? { description: work.summary } : {}),
    ...(work.coverUrl ? { image: absoluteUrl(work.coverUrl) } : {}),
    ...(work.releaseDate ? { datePublished: work.releaseDate } : {}),
    inLanguage: "es",
    byArtist: byArtist(),
    sameAs: work.links.filter((l) => ["spotify", "apple-music", "youtube"].includes(l.platform)).map((l) => l.url),
  };
}

/** Un libro con su autor y fecha */
export function bookSchema(work: Work): Record<string, unknown> {
  return {
    "@context": CONTEXT,
    "@type": "Book",
    name: work.title,
    url: absoluteUrl(work.href),
    ...(work.summary ? { description: work.summary } : {}),
    ...(work.coverUrl ? { image: absoluteUrl(work.coverUrl) } : {}),
    ...(work.releaseDate ? { datePublished: work.releaseDate } : {}),
    inLanguage: "es",
    author: { "@type": "Person", name: site.name, url: absoluteUrl("/") },
  };
}
