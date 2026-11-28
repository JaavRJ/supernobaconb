import type { DiaryEntry, Work, Writing, WritingKind } from "@/types/content";

export const ID_PATTERN = /^[a-z0-9-]+$/;

/** Entrada del diario tal como se guarda en Firestore (`order` ordena la colección) */
export type DiaryDoc = Omit<DiaryEntry, "id"> & { order?: number };

/** Obra tal como se guarda en Firestore */
export type WorkDoc = Omit<Work, "id"> & { order?: number };

/** Escrito tal como se guarda en Firestore: el cuerpo va como texto y el id es el de su obra */
export type WritingDoc = Omit<Writing, "workId" | "body"> & { body?: string; order?: number };

export const KIND_OPTIONS: { value: WritingKind; label: string }[] = [
  { value: "letra", label: "Letra" },
  { value: "poema", label: "Poema" },
  { value: "texto", label: "Texto" },
];

export const KIND_LABEL: Record<WritingKind, string> = { letra: "Letra", poema: "Poema", texto: "Texto" };

/** "Mi canción nueva" -> "mi-cancion-nueva" */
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

/** Párrafos separados por línea en blanco; los saltos sencillos dentro de un párrafo pasan a espacio */
export function textToParagraphs(text: string): string[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n[ \t]*\n/)
    .map((block) =>
      block
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .join(" "),
    )
    .filter(Boolean);
}

/** Fecha ISO de hoy en la zona del artista */
export function todayIso(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date());
}

const dateFormat = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** "2026-03-13" -> "13 de marzo de 2026" */
export function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : dateFormat.format(d);
}
