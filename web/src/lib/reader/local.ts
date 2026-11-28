import type {
  ItemKind,
  ItemTypes,
  ReaderPreferences,
  ReadingProgress,
} from "./types";
import { BDUEM_ID, partKey } from "@/lib/book/paths";

/** Mismas claves de localStorage que el sitio viejo (BDUEM); los demás libros llevan su slug en la clave. */
const PREFERENCES_KEY = "userPreferences";
const PROGRESS_PREFIX = "reading-progress-";
const progressKey = (bookId: string, part: number) => `${PROGRESS_PREFIX}${partKey(bookId, part)}`;

function read<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Almacenamiento lleno o bloqueado: el dato solo vive en memoria.
  }
}

function remove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Sin acceso al almacenamiento: no hay nada que borrar.
  }
}

export function localList<K extends ItemKind>(kind: K): ItemTypes[K][] {
  const data = read<ItemTypes[K][]>(kind);
  return Array.isArray(data) ? data : [];
}

export function localSave<K extends ItemKind>(kind: K, item: ItemTypes[K]): void {
  const items = localList(kind);
  const index = items.findIndex((i) => i.id === item.id);
  if (index >= 0) items[index] = item;
  else items.push(item);
  write(kind, items);
}

export function localDelete(kind: ItemKind, id: string): void {
  write(
    kind,
    localList(kind).filter((i) => i.id !== id),
  );
}

export function localClear(kind: ItemKind): void {
  remove(kind);
}

/** Todo el progreso guardado en este navegador, de cualquier libro */
export function localListProgress(): ReadingProgress[] {
  if (typeof window === "undefined") return [];
  const found: ReadingProgress[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key?.startsWith(PROGRESS_PREFIX)) continue;
      const value = read<ReadingProgress>(key);
      if (value && typeof value.partNumber === "number") found.push(value);
    }
  } catch {
    // Sin acceso al almacenamiento: no hay progreso local.
  }
  return found;
}

export function localSetProgress(progress: ReadingProgress): void {
  write(progressKey(progress.bookId ?? BDUEM_ID, progress.partNumber), progress);
}

export function localClearProgress(progress: Pick<ReadingProgress, "bookId" | "partNumber">): void {
  remove(progressKey(progress.bookId ?? BDUEM_ID, progress.partNumber));
}

export function localGetPreferences(): ReaderPreferences | null {
  return read<ReaderPreferences>(PREFERENCES_KEY);
}

export function localSetPreferences(preferences: ReaderPreferences): void {
  write(PREFERENCES_KEY, preferences);
}
