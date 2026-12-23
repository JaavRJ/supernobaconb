import { CanvasTexture, DataTexture, RGBAFormat, SRGBColorSpace, UnsignedByteType, LinearFilter } from "three";
import type { Texture } from "three";
import { pause } from "../pause";

/** Resplandor suave y blanco: lo comparten el polvo, los halos y las lunas */
export function createGlowTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const g = canvas.getContext("2d");
  if (g) {
    const gradient = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "#fff");
    gradient.addColorStop(0.09, "rgba(255,255,255,.9)");
    gradient.addColorStop(0.22, "rgba(255,255,255,.22)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gradient;
    g.fillRect(0, 0, 128, 128);
  }
  return new CanvasTexture(canvas);
}

/** Aro punteado y tenue de las obras sin publicar */
export function createDottedRingTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d");
  if (g) {
    g.strokeStyle = "#fff";
    g.lineWidth = 2.5;
    g.lineCap = "round";
    g.setLineDash([0.1, 7.2]);
    g.beginPath();
    g.arc(32, 32, 26, 0, Math.PI * 2);
    g.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Cómo se vuelve transparente el fondo negro de una imagen */
export type AlphaMode = "star" | "nebula";

/** Por debajo de este brillo (de 255) la estrella-brújula no deja rastro: su fondo no es negro puro */
const STAR_CUTOFF = 70;

/**
 * Carga una imagen y la convierte a una textura con alfa derivado de su brillo. Con el lienzo
 * transparente, un sprite aditivo con fondo opaco dejaría un cuadro visible. Devuelve una función que
 * cancela la espera; si la imagen falla, no llama a `onLoad` y la escena sigue con el halo.
 */
export function loadAlphaTexture(
  url: string,
  mode: AlphaMode,
  onLoad: (texture: Texture, aspect: number) => void,
): () => void {
  const image = new Image();
  let cancelled = false;
  image.decoding = "async";
  image.onload = async () => {
    const texture = await toAlphaTexture(image, mode, () => cancelled);
    if (texture && !cancelled) onLoad(texture, image.naturalWidth / image.naturalHeight);
  };
  image.src = url;
  return () => {
    cancelled = true;
    image.onload = null;
    image.onerror = null;
  };
}

/** Tiempo de conversión por tarea (ms) antes de ceder el hilo principal */
const SLICE_MS = 6;

async function toAlphaTexture(
  image: HTMLImageElement,
  mode: AlphaMode,
  isCancelled: () => boolean,
): Promise<Texture | null> {
  // Decodifica fuera del hilo principal; si no se puede, `drawImage` lo hace al dibujar
  await image.decode().catch(() => {});
  await pause();
  if (isCancelled()) return null;
  const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  if (!g) return null;
  g.drawImage(image, 0, 0, width, height);
  await pause();
  if (isCancelled()) return null;
  let source: ImageData;
  try {
    source = g.getImageData(0, 0, width, height);
  } catch {
    return null;
  }

  // Se escribe a mano (sin pasar otra vez por el lienzo) para no perder color donde el alfa es bajo
  await pause();
  const out = new Uint8Array(width * height * 4);
  let sliceStart = performance.now();
  for (let y = 0; y < height; y++) {
    if (performance.now() - sliceStart > SLICE_MS) {
      await pause();
      if (isCancelled()) return null;
      sliceStart = performance.now();
    }
    // DataTexture no voltea filas: se invierten aquí
    const from = (height - 1 - y) * width * 4;
    const to = y * width * 4;
    for (let x = 0; x < width * 4; x += 4) {
      const r = source.data[from + x];
      const gr = source.data[from + x + 1];
      const b = source.data[from + x + 2];
      const a = source.data[from + x + 3] / 255;
      if (mode === "star") {
        const luminance = 0.299 * r + 0.587 * gr + 0.114 * b;
        const alpha = Math.max(0, (luminance - STAR_CUTOFF) / (255 - STAR_CUTOFF));
        out[to + x] = out[to + x + 1] = out[to + x + 2] = 255;
        out[to + x + 3] = Math.round(Math.min(1, alpha) * a * 255);
      } else {
        // Color premultiplicado: el alfa es el canal más alto, así negro puro no deja cuadro
        const pr = r * a;
        const pg = gr * a;
        const pb = b * a;
        out[to + x] = Math.round(pr);
        out[to + x + 1] = Math.round(pg);
        out[to + x + 2] = Math.round(pb);
        out[to + x + 3] = Math.round(Math.max(pr, pg, pb));
      }
    }
  }
  const texture = new DataTexture(out, width, height, RGBAFormat, UnsignedByteType);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}
