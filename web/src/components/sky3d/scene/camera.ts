import { MathUtils, PerspectiveCamera } from "three";
import type { SceneInsets } from "../contract";
import type { Vec3 } from "../layout3d";

/** Posición de la cámara en esféricas alrededor de un punto: x, y, z es el punto que mira */
export interface Pose {
  x: number;
  y: number;
  z: number;
  /** Distancia al punto */
  r: number;
  /** Giro horizontal */
  th: number;
  /** Ángulo desde la vertical: pequeño mira desde arriba, cerca de 1.5 casi de lado */
  ph: number;
}

const FOV = 38;
const TAN_HALF = Math.tan(MathUtils.degToRad(FOV / 2));
const MIN_R = 4.5;
const PH_MIN = 0.25;
const PH_MAX = 1.5;
const FLIGHT_MS = 1300;
const TWO_PI = Math.PI * 2;

/** Pantalla angosta (celular en vertical): se encuadra más lejos y con otro ángulo */
export function isNarrow(width: number): boolean {
  const w = width > 0 ? width : typeof window !== "undefined" ? window.innerWidth : 1024;
  return w < 700;
}

/** Distancia a la que una esfera de radio `extent` cabe a lo ancho (y a lo alto) del lienzo */
function fit(extentH: number, extentV: number, width: number, height: number): number {
  const tanV = TAN_HALF;
  const tanH = TAN_HALF * (width / height);
  const dist = (extent: number, tan: number) => extent / (tan / Math.sqrt(1 + tan * tan));
  return Math.max(dist(extentH, tanH), dist(extentV, tanV));
}

/** Todo el disco en cuadro, también en vertical; `reach` es lo más lejano que importa (disco y nombres de brazo) */
export function homePose(reach: number, width: number, height: number): Pose {
  const narrow = isNarrow(width);
  const ph = narrow ? 0.6 : 1.02;
  // Margen para que los nombres de brazo y la barra inferior no se corten
  const margin = width / height < 0.8 ? 1 : 1.18;
  const r = fit(reach + 0.8, reach * Math.cos(ph) + 2.4, width, height) * margin;
  // En celular mira un poco más abajo: sube el mapa y deja libre la barra de controles
  return { x: 0, y: narrow ? -2 : 0.2, z: 0, r: Math.max(r, MIN_R), th: narrow ? 1.15 : 0.5, ph };
}

/** Enmarca un brazo; `focusRadius` es la distancia pensada para pantallas anchas y crece en las angostas */
export function armPose(focus: Vec3, focusRadius: number, width: number, height: number, th: number): Pose {
  const aspect = width / height;
  const factor = Math.max(1, Math.min(1.8, 0.85 / aspect));
  const centered = Math.hypot(focus[0], focus[2]) < 0.01;
  return {
    x: focus[0],
    y: focus[1],
    z: focus[2],
    r: focusRadius * factor,
    // El centro conserva el giro actual; los demás se miran desde afuera, de lado
    th: centered ? th : Math.atan2(focus[0], focus[2]) + 0.35,
    ph: centered ? 0.95 : 1.02,
  };
}

/** Se acerca a una estrella (11), luna (7) o nebulosa (13) */
export function bodyPose(
  at: { x: number; y: number; z: number },
  kind: "star" | "moon" | "nebula",
  width: number,
  height: number,
  th: number,
): Pose {
  const base = kind === "moon" ? 7 : kind === "nebula" ? 13 : 11;
  const factor = width / height < 0.8 ? 1.25 : 1;
  return { x: at.x, y: at.y, z: at.z, r: base * factor, th, ph: 1.05 };
}

/** Cámara de órbita propia: estado, vuelos suaves y desplazamiento del centro visual */
export class CameraRig {
  readonly camera = new PerspectiveCamera(FOV, 1, 0.1, 200);
  readonly pose: Pose = { x: 0, y: 0, z: 0, r: 30, th: 0.5, ph: 1.02 };
  maxR = 60;

  private readonly from: Pose = { ...this.pose };
  private readonly to: Pose = { ...this.pose };
  private startedAt = 0;
  private flying = false;
  private readonly insets = { right: 0, bottom: 0 };
  private readonly insetsTarget = { right: 0, bottom: 0 };

  get isFlying(): boolean {
    return this.flying;
  }

  /** Hacia dónde va la cámara (el destino del vuelo, o donde está) */
  get destination(): Pose {
    return this.flying ? this.to : this.pose;
  }

  /** Vuela por el camino angular corto; con `instant` salta */
  flyTo(target: Pose, now: number, instant: boolean): void {
    let d = (target.th - this.pose.th) % TWO_PI;
    if (d > Math.PI) d -= TWO_PI;
    if (d < -Math.PI) d += TWO_PI;
    const th = this.pose.th + d;
    const r = MathUtils.clamp(target.r, MIN_R, this.maxR);
    if (instant) {
      Object.assign(this.pose, target, { th, r });
      this.flying = false;
      return;
    }
    Object.assign(this.from, this.pose);
    Object.assign(this.to, target, { th, r });
    this.startedAt = now;
    this.flying = true;
  }

  /** Corta el vuelo donde va (por ejemplo al arrastrar) */
  interrupt(): void {
    this.flying = false;
  }

  /** Salta al final del vuelo en curso (movimiento reducido) */
  finish(): void {
    if (!this.flying) return;
    Object.assign(this.pose, this.to);
    this.flying = false;
  }

  rotate(horizontal: number, vertical: number): void {
    this.flying = false;
    this.pose.th += horizontal;
    this.pose.ph = MathUtils.clamp(this.pose.ph + vertical, PH_MIN, PH_MAX);
  }

  /** Acerca (factor > 1) o aleja de inmediato */
  dolly(factor: number): void {
    this.flying = false;
    this.pose.r = MathUtils.clamp(this.pose.r / factor, MIN_R, this.maxR);
  }

  /** Giro lento de reposo */
  drift(radians: number): void {
    this.pose.th += radians;
  }

  /** Avanza el vuelo; true si la cámara se movió */
  step(now: number): boolean {
    if (!this.flying) return false;
    const t = Math.min(1, (now - this.startedAt) / FLIGHT_MS);
    const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const p = this.pose;
    p.x = this.from.x + (this.to.x - this.from.x) * e;
    p.y = this.from.y + (this.to.y - this.from.y) * e;
    p.z = this.from.z + (this.to.z - this.from.z) * e;
    p.r = this.from.r + (this.to.r - this.from.r) * e;
    p.th = this.from.th + (this.to.th - this.from.th) * e;
    p.ph = this.from.ph + (this.to.ph - this.from.ph) * e;
    if (t === 1) this.flying = false;
    return true;
  }

  /** Distancia máxima de la cámara; el plano lejano cubre también el fondo de estrellas (radio 60) */
  setLimits(maxR: number, reach: number): void {
    this.maxR = maxR;
    this.camera.far = maxR + reach + 80;
  }

  setInsets(insets: SceneInsets, instant: boolean): void {
    this.insetsTarget.right = Math.max(0, insets.right);
    this.insetsTarget.bottom = Math.max(0, insets.bottom);
    if (instant) Object.assign(this.insets, this.insetsTarget);
  }

  /** Acerca los márgenes a su destino; true si todavía se mueven */
  stepInsets(dt: number): boolean {
    const k = Math.min(1, dt * 9);
    const a = this.stepInset("right", k);
    const b = this.stepInset("bottom", k);
    return a || b;
  }

  private stepInset(key: "right" | "bottom", k: number): boolean {
    const diff = this.insetsTarget[key] - this.insets[key];
    if (Math.abs(diff) < 0.5) {
      this.insets[key] = this.insetsTarget[key];
      return false;
    }
    this.insets[key] += diff * k;
    return true;
  }

  /** Coloca la cámara y desplaza el centro visual hacia lo que la ficha deja libre */
  place(width: number, height: number): void {
    const { camera, pose } = this;
    const s = Math.sin(pose.ph);
    camera.position.set(
      pose.x + Math.sin(pose.th) * s * pose.r,
      pose.y + Math.cos(pose.ph) * pose.r,
      pose.z + Math.cos(pose.th) * s * pose.r,
    );
    camera.lookAt(pose.x, pose.y, pose.z);
    camera.aspect = width / height;
    if (this.insets.right > 0 || this.insets.bottom > 0) {
      camera.setViewOffset(width, height, this.insets.right / 2, this.insets.bottom / 2, width, height);
    } else {
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  /** Píxeles por unidad del mundo a un metro de distancia: radio en pantalla = tamaño * esto / profundidad */
  pixelsPerUnit(height: number): number {
    return height / (2 * TAN_HALF);
  }
}
