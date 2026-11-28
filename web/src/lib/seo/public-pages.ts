import { getEra, toLocalDateString } from "@/content";
import { site } from "@/content/site";
import { getBookIds, getBookParts, isPartPublished, partHref } from "@/lib/book";
import { content } from "@/lib/content";
import { scheduledCacheLife } from "@/lib/schedule";
import type { Work } from "@/types/content";

export interface PublicPage {
  path: string;
  /** Fecha ISO (YYYY-MM-DD) de publicación, si la hay */
  date?: string;
  kind: "section" | "work" | "book" | "part" | "writing" | "diary";
}

/** Una obra se lista si no está oculta, ya salió y su era no es una nebulosa (esas no revelan nada) */
function isListable(work: Work, today: string): boolean {
  if (work.hidden) return false;
  if (work.releaseDate && work.releaseDate > today) return false;
  return getEra(work.era)?.phase !== "nebulosa";
}

/**
 * Rutas públicas con página propia: las secciones del menú y el contenido ya publicado
 * (sencillos, libros y sus partes, escritos, proyectos y diario). Usa las mismas reglas que las páginas:
 * ocultas y fechas futuras fuera; puzzles, admin y api nunca entran.
 * Cacheada con el perfil de publicación: se renueva al guardar en el admin y al llegar una fecha.
 */
export async function getPublicPages(): Promise<PublicPage[]> {
  "use cache";
  await scheduledCacheLife();

  const today = toLocalDateString(new Date());
  const c = await content();
  const pages: PublicPage[] = site.nav.map((item) => ({ path: item.href, kind: "section" }));

  for (const w of c.getWorksByConstellation("supernoba")) {
    if (isListable(w, today)) pages.push({ path: `/musica/${w.id}`, date: w.releaseDate, kind: "work" });
  }

  for (const id of await getBookIds()) {
    const book = c.getWork(id);
    if (!book || !isListable(book, today)) continue;
    pages.push({ path: `/libros/${id}`, date: book.releaseDate, kind: "book" });
    for (const part of await getBookParts(id)) {
      if (isPartPublished(part, new Date())) pages.push({ path: partHref(id, part.number), date: part.releaseDate, kind: "part" });
    }
  }

  for (const w of c.getWritings()) {
    if (isListable(w, today)) pages.push({ path: `/libros/escritos/${w.id}`, date: w.releaseDate, kind: "writing" });
  }

  for (const p of c.getProjects()) {
    if (isListable(p, today)) pages.push({ path: `/proceso/${p.id}`, date: p.releaseDate, kind: "diary" });
  }
  for (const e of c.getDiary()) {
    if (e.date <= today) pages.push({ path: `/proceso/${e.id}`, date: e.date, kind: "diary" });
  }

  return pages;
}
