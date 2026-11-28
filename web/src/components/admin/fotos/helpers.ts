import { withBasePath } from "@/lib/base-path";
import type { Photo, Product } from "@/types/content";

/** Foto tal como se guarda en Firestore: `order` ordena la galería */
export type PhotoDoc = Omit<Photo, "id"> & { order?: number; caption?: string };

/** Producto tal como se guarda en Firestore */
export type ProductDoc = Omit<Product, "id"> & { order?: number };

/** Lo que el admin necesita de una obra (documento de `works`) */
export interface WorkRef {
  title: string;
}

export const SOURCE_OPTIONS: { value: Photo["source"]; label: string }[] = [
  { value: "kit", label: "Kit de prensa" },
  { value: "libro", label: "Libro" },
];

/** El texto es una URL https completa */
export function isHttpUrl(text: string): boolean {
  try {
    const u = new URL(text.trim());
    return u.protocol === "https:";
  } catch {
    return false;
  }
}

/** "Mi producto nuevo" -> "mi-producto-nuevo" */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Siguiente valor de `order` de una colección (el campo numérico más alto + 1) */
export function nextOrder(items: readonly { order?: number }[]): number {
  const orders = items.map((i) => i.order).filter((o): o is number => typeof o === "number" && Number.isFinite(o));
  return orders.length ? Math.max(...orders) + 1 : 0;
}

/** Ordena por `order` (los que no lo tienen, al final) y desempata por id */
export function sortByOrder<T extends { id: string; order?: number }>(items: readonly T[]): T[] {
  const key = (i: T) => (typeof i.order === "number" ? i.order : Number.POSITIVE_INFINITY);
  return [...items].sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    if (ka !== kb) return ka < kb ? -1 : 1;
    return a.id.localeCompare(b.id);
  });
}

/** Miniatura ligera: si la imagen está en Cloudinary pide una versión pequeña y optimizada */
export function thumbUrl(src: string, width = 480): string {
  const marker = "/image/upload/";
  const at = src.indexOf(marker);
  if (!src.includes("res.cloudinary.com") || at === -1) return withBasePath(src);
  const head = src.slice(0, at + marker.length);
  return `${head}f_auto,q_auto,w_${width}/${src.slice(at + marker.length)}`;
}

/** Id nuevo para una foto subida */
export function newPhotoId(): string {
  return `foto-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
}
