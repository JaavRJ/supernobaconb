import type { EraThemeTokens } from "./theme";

/** Las tres constelaciones (ámbitos) del cielo */
export type ConstellationId = "jabi" | "noba" | "supernoba";

export interface Constellation {
  id: ConstellationId;
  /** Nombre tal cual se escribe: "Jabi", "noba", "Supernoba" */
  name: "Jabi" | "noba" | "Supernoba";
  /** Faceta del artista */
  facet: "el que piensa" | "el que escribe" | "el que canta";
  description: string;
  /** Color base (CSS) de las líneas y estrellas de la constelación */
  color: string;
  /** Centro de la constelación en el cielo, normalizado 0–1 */
  skyRegion: { x: number; y: number };
}

// Las partes de un libro viven en `Work.parts`, no como obras propias.
export type WorkType =
  | "libro"
  | "sencillo"
  | "ep"
  | "album"
  | "video"
  | "proyecto"
  | "puzzle"
  | "escrito";

export interface WorkLink {
  platform:
    | "spotify"
    | "apple-music"
    | "youtube"
    | "smartlink"
    | "repo"
    | "demo"
    | "tienda"
    | "web";
  url: string;
  label?: string;
}

/** Una obra: una estrella dentro de su constelación */
export interface Work {
  /** Slug único */
  id: string;
  title: string;
  constellation: ConstellationId;
  type: WorkType;
  /** Id de la era a la que pertenece */
  era: string;
  /** Núcleo de la era (el libro) u obra satélite */
  role: "nucleo" | "orbita";
  /** Fecha ISO YYYY-MM-DD; ausente si aún no se publica */
  releaseDate?: string;
  /** La fecha es aproximada */
  dateApproximate?: boolean;
  summary: string;
  /** Portada real de la obra (1400 px) */
  coverUrl?: string;
  /** Portada chica (512 px) para el reproductor y la sesión de medios */
  coverSmallUrl?: string;
  /** Foto para su polaroid en la era (se muestra en blanco y negro) */
  photoUrl?: string;
  links: WorkLink[];
  /** Ruta interna del sitio */
  href: string;
  /** Canciones de la obra (ids de Track) */
  trackIds?: string[];
  /** Partes (solo libros) */
  parts?: { number: number; title: string; subtitle?: string; releaseDate: string }[];
  /** Posición manual en el cielo, normalizada 0–1 */
  skyPosition?: { x: number; y: number };
  /** Estrella oculta (secreto) */
  hidden?: boolean;
}

/** Ciclo de vida de una era, como el de una estrella */
export type EraPhase = "nebulosa" | "encendida" | "orbita" | "cerrada";

export interface Era {
  id: string;
  /** null mientras la era es nebulosa */
  name: string | null;
  /** Libro núcleo; null si aún no se revela */
  coreWorkId: string | null;
  phase: EraPhase;
  /** Fecha ISO en que empezó cada fase */
  phaseDates: Partial<Record<EraPhase, string>>;
  description: string;
  /** Ruta interna oculta a la que lleva la señal de la nebulosa (no revela nada en el cielo) */
  signalHref?: string;
  theme: EraThemeTokens;
}

export type ThreadKind =
  | "inspira"
  | "continua"
  | "comparte-universo"
  | "guino"
  | "construye";

/** Hilo: conexión entre dos obras */
export interface Thread {
  id: string;
  /** Id de la obra origen */
  from: string;
  /** Id de la obra destino */
  to: string;
  kind: ThreadKind;
  /** Parte concreta del libro origen */
  fromPart?: number;
  note?: string;
}

export type SignalKind = "video" | "frase" | "imagen";

/** Señal de una nebulosa */
export interface Signal {
  id: string;
  /** Id de la era */
  era: string;
  kind: SignalKind;
  /** Texto de la frase, o URL del video o la imagen */
  content: string;
  alt?: string;
  date: string;
  active: boolean;
}

export interface Track {
  id: string;
  workId: string;
  number: number;
  title: string;
  durationSec: number;
  explicit: boolean;
  links: WorkLink[];
  /** Audio para el reproductor propio */
  audioUrl?: string;
  /** Letra: estrofas, cada una con sus líneas */
  lyrics?: string[][];
  /** Créditos: persona y los roles que tuvo en la canción */
  credits?: { name: string; roles: string[] }[];
}

/** Lo que el reproductor (cliente) necesita saber de la obra de una canción */
export interface PlayerWork {
  title: string;
  /** Ruta interna de la obra */
  href: string;
  coverUrl?: string;
  /** Portada chica para la barra y la sesión de medios */
  coverSmallUrl?: string;
  /** Tema de su era; sin él el reproductor usa la base radiante */
  theme?: EraThemeTokens;
}

/** Canción de la cola del reproductor: la canción y los datos de su obra, que arma el servidor */
export interface PlayerTrack extends Track {
  work?: PlayerWork;
}

/** Captura de pantalla de un proyecto */
export interface ProjectScreenshot {
  src: string;
  width: number;
  height: number;
  alt: string;
  caption?: string;
}

/** Ficha de un proyecto de Jabi; se une a su obra por `workId` */
export interface ProjectDetail {
  workId: string;
  tagline: string;
  paragraphs: string[];
  role?: string;
  /** Premio o mención */
  recognition?: string;
  /** Evento o reto en que nació */
  context?: string;
  highlights: string[];
  stack: string[];
  screenshots: ProjectScreenshot[];
  /** Repositorio público, o `private` si no se puede abrir */
  repo: { url: string } | { private: true };
  demo?: { url: string; label: string };
  /** URL de YouTube */
  video?: string;
}

/** Entrada del diario de Proceso */
export interface DiaryEntry {
  id: string;
  /** Fecha ISO (YYYY-MM-DD) */
  date: string;
  title: string;
  paragraphs: string[];
  images?: { src: string; width: number; height: number; alt: string; caption?: string }[];
  /** Obra de la que habla la entrada */
  workId?: string;
}

export type WritingKind = "letra" | "poema" | "texto";

/** Contenido de un escrito suelto; se une a su obra (tipo `escrito`) por `workId` */
export interface Writing {
  workId: string;
  kind: WritingKind;
  /** Estrofas con sus versos; un texto en prosa es un bloque con un párrafo por elemento */
  body: string[][];
  /** Nota del autor al pie */
  note?: string;
}

/** Videoclip */
export interface Video {
  id: string;
  title: string;
  /** URL de YouTube */
  url: string;
  workId: string;
  trackId?: string;
  date: string;
}

/** Foto de la galería */
export interface Photo {
  id: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  /** De dónde viene: el kit de prensa o el libro (sitio anterior) */
  source: "kit" | "libro";
  /** Pie que se lee bajo la foto */
  caption?: string;
}

/** Producto de la tienda, que se compra en un sitio externo */
export interface Product {
  id: string;
  name: string;
  description: string;
  format: string;
  image: { src: string; width: number; height: number; alt: string };
  price?: string;
  buy: { url: string; store: string };
  workId?: string;
}
