import type { ConstellationId } from "@/types/content";
import type { SkyMapData } from "./layout3d";

/** Frontera entre la interfaz (React, DOM) y la escena (three). Sin three: lo importa cualquiera de los dos lados. */

/** Punto proyectado a píxeles CSS, relativo a la esquina superior izquierda del lienzo */
export interface ScreenPoint {
  x: number;
  y: number;
  /** Delante de la cámara y dentro del lienzo (con un margen) */
  visible: boolean;
  /** Radio en pantalla de lo dibujado, para separar la etiqueta */
  radius: number;
}

/** Posiciones del cuadro actual; la escena reutiliza el objeto y los puntos, no hay que guardarlos */
export interface SceneFrame {
  stars: ReadonlyMap<string, ScreenPoint>;
  nebulas: ReadonlyMap<string, ScreenPoint>;
  armLabels: ReadonlyMap<ConstellationId, ScreenPoint>;
}

/** Qué se mira; `selected` es el id de una estrella, luna o nebulosa */
export interface SceneView {
  arm: ConstellationId | null;
  selected: string | null;
}

/** Espacio del lienzo que tapa la ficha (px CSS): la cámara centra en lo que queda libre */
export interface SceneInsets {
  right: number;
  bottom: number;
}

export interface SceneOptions {
  /** Si se aborta mientras la escena se arma, se limpia sola y devuelve null */
  signal: AbortSignal;
  reducedMotion: boolean;
  onFrame: (frame: SceneFrame) => void;
  /** Se pintó el primer cuadro: ya se puede mostrar el lienzo */
  onReady: () => void;
  /** Se perdió el contexto WebGL: la interfaz vuelve al mapa 2D y llama a `dispose` */
  onLost: () => void;
}

export interface SceneHandle {
  /** Resalta y vuela (o salta, con movimiento reducido) hacia lo indicado */
  setView: (view: SceneView) => void;
  setInsets: (insets: SceneInsets) => void;
  /** Brilla una estrella al pasar el ratón o con el foco; null la apaga */
  setHover: (id: string | null) => void;
  /** Mayor que 1 acerca */
  zoomBy: (factor: number) => void;
  /** Gira la cámara (radianes), para las flechas del teclado */
  rotateBy: (horizontal: number, vertical: number) => void;
  setReducedMotion: (reduced: boolean) => void;
  dispose: () => void;
}

/**
 * Lo implementa `scene/index.ts` con el nombre `createSkyScene`. Se arma en varias tareas cortas; se rechaza si
 * no hay WebGL y da null si se abortó antes de terminar.
 */
export type CreateSkyScene = (
  canvas: HTMLCanvasElement,
  data: SkyMapData,
  options: SceneOptions,
) => Promise<SceneHandle | null>;
