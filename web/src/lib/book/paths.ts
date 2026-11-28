/**
 * Dónde vive cada libro y cómo se nombran sus datos. Es la única capa que sabe que BDUEM conserva las
 * rutas del sitio viejo (`parts`, `authorNotes`, claves del lector) y que los libros nuevos van por libro.
 * Sin dependencias de servidor: la usan el sitio, el lector (cliente) y el admin.
 */

/** El primer libro: conserva las colecciones y claves del sitio viejo */
export const BDUEM_ID = "bduem";

export const isLegacyBook = (bookId: string): boolean => bookId === BDUEM_ID;

/** 3 -> "parte-3" */
export function partSlug(partNumber: number): string {
  return `parte-${partNumber}`;
}

export const bookHref = (bookId: string): string => `/libros/${bookId}`;

export const partHref = (bookId: string, partNumber: number): string =>
  `${bookHref(bookId)}/leer/${partSlug(partNumber)}`;

export const pdfHref = (bookId: string, partNumber: number): string => `${partHref(bookId, partNumber)}/pdf`;

/** Nombre corto para la barra del lector y los archivos: BDUEM conserva su sigla */
export function bookLabel(bookId: string, title: string): string {
  return isLegacyBook(bookId) ? "BDUEM" : title;
}

/** Nombre del PDF descargado de una parte */
export function pdfFileName(bookId: string, partNumber: number): string {
  return `${isLegacyBook(bookId) ? "BDUEM" : bookId}-Parte-${partNumber}.pdf`;
}

/** Colección de Firestore con las notas del autor del libro */
export function notesCollection(bookId: string): string {
  return isLegacyBook(bookId) ? "authorNotes" : `books/${bookId}/notes`;
}

/** Documento con el texto de una parte de un libro nuevo (BDUEM usa `parts/{n}/chapters`) */
export function partTextDocPath(bookId: string, partNumber: number): string {
  return `books/${bookId}/parts/${partNumber}`;
}

/**
 * Identificador de una parte para lo que guarda el lector (progreso, reacciones): el de BDUEM es
 * el de siempre (`part-N`) y el de otro libro lleva su slug, para que no choquen.
 */
export function partKey(bookId: string, partNumber: number): string {
  return isLegacyBook(bookId) ? `part-${partNumber}` : `${bookId}-part-${partNumber}`;
}

/** Id de las reacciones de un capítulo: `{parte}_{capítulo}` en BDUEM, con el slug adelante en los demás */
export function reactionKey(bookId: string, partNumber: number, chapterIndex: number): string {
  return isLegacyBook(bookId) ? `${partNumber}_${chapterIndex}` : `${bookId}_${partNumber}_${chapterIndex}`;
}
