import type { BookPartMeta } from "./data";

/** Opciones de un selector con las partes del libro */
export function partOptions(parts: BookPartMeta[]): { value: string; label: string }[] {
  return parts.map((p) => ({ value: String(p.number), label: `Parte ${p.number}${p.title ? ` · ${p.title}` : ""}` }));
}

/** Nombre de respaldo para el capítulo único de una parte sin títulos en negritas */
export function partTitle(partNumber: number): string {
  return `Parte ${partNumber}`;
}
