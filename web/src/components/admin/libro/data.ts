"use client";

import { withoutUndefined } from "@/lib/admin/clean";
import { isLegacyBook, notesCollection, partTextDocPath } from "@/lib/book/paths";

/**
 * Lecturas y escrituras de un libro en Firestore (SDK del cliente). BDUEM usa las rutas del sitio viejo
 * (`parts/{n}/chapters`, `authorNotes`); los demás libros, `books/{slug}/parts/{n}` y `books/{slug}/notes`.
 * Esa diferencia vive solo aquí y en `lib/book/paths`.
 */

async function firestore() {
  const [fs, { getDb }] = await Promise.all([import("firebase/firestore"), import("@/lib/firebase")]);
  return { fs, db: getDb() };
}

export interface BookPartMeta {
  number: number;
  title: string;
  subtitle?: string;
  releaseDate: string;
}

/** `parts` de la obra del libro (`works/{slug}`); `null` si el documento aún no existe */
export async function readWorkParts(bookId: string): Promise<BookPartMeta[] | null> {
  const { fs, db } = await firestore();
  const snap = await fs.getDoc(fs.doc(db, "works", bookId));
  if (!snap.exists()) return null;
  const parts = snap.data().parts;
  return Array.isArray(parts) ? (parts as BookPartMeta[]) : [];
}

export async function writeWorkParts(bookId: string, parts: BookPartMeta[]): Promise<void> {
  const { fs, db } = await firestore();
  await fs.updateDoc(fs.doc(db, "works", bookId), { parts: withoutUndefined(parts) });
}

export interface PartChapterDocs {
  /** Ids de los documentos de texto de la parte, en el orden en que el sitio los une */
  ids: string[];
  /** Contenido unido igual que lo lee el sitio (`fetchPartHtml`) */
  html: string;
}

export async function readPartText(bookId: string, partNumber: number): Promise<PartChapterDocs> {
  const { fs, db } = await firestore();
  if (!isLegacyBook(bookId)) {
    const snap = await fs.getDoc(fs.doc(db, partTextDocPath(bookId, partNumber)));
    return snap.exists()
      ? { ids: [String(partNumber)], html: String(snap.data().content ?? "") }
      : { ids: [], html: "" };
  }
  const snap = await fs.getDocs(fs.collection(db, "parts", String(partNumber), "chapters"));
  const docs = snap.docs.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return {
    ids: docs.map((d) => d.id),
    html: docs.map((d) => String(d.data().content ?? "")).join("\n"),
  };
}

/**
 * Guarda el texto completo de la parte sin tocar los demás campos del documento; si no existía, lo crea con el
 * título de la parte. BDUEM: `parts/{n}/chapters/{docId}` (por defecto `0`); otro libro: `books/{slug}/parts/{n}`.
 */
export async function writePartText(
  bookId: string,
  partNumber: number,
  partTitle: string,
  html: string,
  docId = "0",
): Promise<void> {
  const { fs, db } = await firestore();
  if (!isLegacyBook(bookId)) {
    await fs.setDoc(
      fs.doc(db, partTextDocPath(bookId, partNumber)),
      { number: partNumber, title: partTitle, content: html, updatedAt: fs.serverTimestamp() },
      { merge: true },
    );
    return;
  }
  const ref = fs.doc(db, "parts", String(partNumber), "chapters", docId);
  const existing = await fs.getDoc(ref);
  const base = existing.exists() ? {} : { number: "1", title: partTitle };
  await fs.setDoc(ref, { ...base, content: html, updatedAt: fs.serverTimestamp() }, { merge: true });
}

export interface AuthorNoteDoc {
  id: string;
  partNumber: number;
  chapterIndex: number;
  triggerText: string;
  noteTitle: string;
  noteContent: string;
  type: "tooltip" | "modal";
}

export async function writeAuthorNote(bookId: string, note: AuthorNoteDoc): Promise<void> {
  const { fs, db } = await firestore();
  await fs.setDoc(
    fs.doc(db, notesCollection(bookId), note.id),
    withoutUndefined({ ...note, createdAt: fs.serverTimestamp() }),
    { merge: true },
  );
}

/** Primer id numérico libre a partir de `candidate` (comprueba Firestore, no solo la lista en pantalla) */
export async function freeNoteId(bookId: string, candidate: number): Promise<string> {
  const { fs, db } = await firestore();
  let n = candidate;
  while ((await fs.getDoc(fs.doc(db, notesCollection(bookId), String(n)))).exists()) n += 1;
  return String(n);
}

export async function deleteAuthorNote(bookId: string, id: string): Promise<void> {
  const { fs, db } = await firestore();
  await fs.deleteDoc(fs.doc(db, notesCollection(bookId), id));
}
