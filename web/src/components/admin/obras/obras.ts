import type { Work, WorkLink, WorkType } from "@/types/content";

/** Obra tal como vive en Firestore: los campos de `Work` más el `order` que usa el sitio para desempates. */
export type WorkDoc = Work & { order?: number };

export const TYPE_OPTIONS: { value: WorkType; label: string }[] = [
  { value: "libro", label: "Libro" },
  { value: "sencillo", label: "Sencillo" },
  { value: "ep", label: "EP" },
  { value: "album", label: "Álbum" },
  { value: "video", label: "Video" },
  { value: "proyecto", label: "Proyecto" },
  { value: "puzzle", label: "Puzzle" },
  { value: "escrito", label: "Escrito" },
];

/** Tipos de cada disciplina del admin */
export const MUSIC_TYPES: WorkType[] = ["sencillo", "ep", "album"];
export const BOOK_TYPES: WorkType[] = ["libro"];
export const PROCESS_TYPES: WorkType[] = ["proyecto"];
/** Tipos sin apartado propio: se editan en la vista general */
export const OTHER_TYPES: WorkType[] = ["video", "puzzle", "escrito"];

/** Apartado del admin donde se edita una obra de ese tipo; `null` si no tiene (se edita en Obras) */
export function sectionFor(type: WorkType): { href: string; label: string } | null {
  if (MUSIC_TYPES.includes(type)) return { href: "/admin/musica", label: "Música" };
  if (BOOK_TYPES.includes(type)) return { href: "/admin/literatura", label: "Literatura" };
  if (PROCESS_TYPES.includes(type)) return { href: "/admin/proceso", label: "Proceso" };
  return null;
}

export type WorkState = "oculta" | "por publicar" | "publicada";

/** Estado de una obra: oculta, sin fecha o con fecha futura (por publicar), o publicada */
export function workState(work: { hidden?: boolean; releaseDate?: string }, today: string): WorkState {
  if (work.hidden) return "oculta";
  if (!work.releaseDate || work.releaseDate > today) return "por publicar";
  return "publicada";
}

export const PLATFORM_OPTIONS: { value: WorkLink["platform"]; label: string }[] = [
  { value: "spotify", label: "Spotify" },
  { value: "apple-music", label: "Apple Music" },
  { value: "youtube", label: "YouTube" },
  { value: "smartlink", label: "Smartlink" },
  { value: "repo", label: "Repositorio" },
  { value: "demo", label: "Demo" },
  { value: "tienda", label: "Tienda" },
  { value: "web", label: "Web" },
];

export const ROLE_OPTIONS = [
  { value: "orbita", label: "Órbita (obra satélite)" },
  { value: "nucleo", label: "Núcleo (el libro de la era)" },
];

export const SLUG = /^[a-z0-9-]+$/;

export function typeLabel(type: WorkType): string {
  return TYPE_OPTIONS.find((t) => t.value === type)?.label ?? type;
}

/** Ruta sugerida de la obra según su tipo; vacía mientras no haya id. */
export function suggestHref(type: WorkType, id: string): string {
  if (!id) return "";
  switch (type) {
    case "libro":
      return `/libros/${id}`;
    case "escrito":
      return `/libros/escritos/${id}`;
    case "proyecto":
      return `/proceso/${id}`;
    case "puzzle":
      return `/${id}`;
    default:
      return `/musica/${id}`;
  }
}

/** Portada chica (512 px) a partir de la URL de Cloudinary: inserta la transformación tras `/upload/`. */
export function smallCoverUrl(url: string): string {
  const marker = "/upload/";
  const at = url.indexOf(marker);
  if (at === -1) return url;
  const head = url.slice(0, at + marker.length);
  return `${head}w_512,h_512,c_fill,f_auto,q_auto/${url.slice(at + marker.length)}`;
}

/** Siguiente `order` para una obra nueva. */
export function nextOrder(items: { order?: number }[]): number {
  return items.reduce((max, w) => Math.max(max, typeof w.order === "number" ? w.order : -1), -1) + 1;
}
