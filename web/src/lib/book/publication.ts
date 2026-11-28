import { getEra, toLocalDateString } from "@/content";
import { content } from "@/lib/content";
import type { Era, Work } from "@/types/content";
import { BDUEM_ID, partSlug } from "./paths";

export { partSlug };

type WorkPart = NonNullable<Work["parts"]>[number];

/** El libro con ese slug: una obra de tipo libro y visible; `undefined` si no existe */
export async function getBook(bookId: string): Promise<Work | undefined> {
  const work = (await content()).getWork(bookId);
  return work && work.type === "libro" && !work.hidden ? work : undefined;
}

/** Slugs de todos los libros (para generar sus rutas) */
export async function getBookIds(): Promise<string[]> {
  return (await content()).getWorksByConstellation("noba").filter((w) => w.type === "libro" && !w.hidden).map((w) => w.id);
}

/**
 * Era con la que se pinta un libro. Solo BDUEM tiene tema propio (el monocromo de su era): los demás
 * usan la base radiante hasta que se decida su tema con el artista.
 */
export function getBookEra(book: Work): Era | null {
  return book.id === BDUEM_ID ? (getEra(book.era) ?? null) : null;
}

/** Partes del libro según el contenido del sitio (vacío si el libro no existe) */
export async function getBookParts(bookId: string = BDUEM_ID): Promise<WorkPart[]> {
  return (await getBook(bookId))?.parts ?? [];
}

export async function getPartMeta(bookId: string, partNumber: number): Promise<WorkPart | undefined> {
  return (await getBookParts(bookId)).find((p) => p.number === partNumber);
}

/**
 * Una parte se publica al llegar su `releaseDate` (día calendario de México).
 * Pura: recibe `now` en lugar de leer el reloj.
 */
export function isPartPublished(part: Pick<WorkPart, "releaseDate">, now: Date): boolean {
  return part.releaseDate <= toLocalDateString(now);
}

/** "parte-3" -> 3; `null` si el slug no es de una parte del libro */
export async function parsePartSlug(bookId: string, slug: string): Promise<number | null> {
  const match = /^parte-([1-9]\d*)$/.exec(slug);
  if (!match) return null;
  const n = Number(match[1]);
  return (await getPartMeta(bookId, n)) ? n : null;
}
