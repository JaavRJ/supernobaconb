import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Line,
  LineBasicMaterial,
  LineDashedMaterial,
  LineSegments,
} from "three";
import type { Vec3 } from "../layout3d";

/** Mezcla común a todo lo luminoso: suma luz y no escribe profundidad */
export const ADDITIVE = { transparent: true, depthWrite: false, blending: AdditiveBlending } as const;

/** Resplandor del centro: el único color cálido del mapa (junto con el hilo "inspira") */
export const WARM = 0xf2d9a6;

export function geometryFrom(positions: ArrayLike<number>): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(Array.from(positions), 3));
  return geometry;
}

/** Puntos de un círculo en el plano XZ, con el primero repetido al final */
export function circlePoints(radius: number, segments: number): number[] {
  const out: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    out.push(Math.cos(a) * radius, 0, Math.sin(a) * radius);
  }
  return out;
}

export function polyline(
  positions: ArrayLike<number>,
  opacity: number,
  options: { color?: number; dash?: readonly [number, number] } = {},
): Line<BufferGeometry, LineBasicMaterial | LineDashedMaterial> {
  const geometry = geometryFrom(positions);
  const { color = 0xffffff, dash } = options;
  const material = dash
    ? new LineDashedMaterial({ color, opacity, dashSize: dash[0], gapSize: dash[1], ...ADDITIVE })
    : new LineBasicMaterial({ color, opacity, ...ADDITIVE });
  const line = new Line<BufferGeometry, LineBasicMaterial | LineDashedMaterial>(geometry, material);
  if (dash) line.computeLineDistances();
  return line;
}

export function segments(positions: ArrayLike<number>, opacity: number, dash?: readonly [number, number]): LineSegments {
  const geometry = geometryFrom(positions);
  const material = dash
    ? new LineDashedMaterial({ color: 0xffffff, opacity, dashSize: dash[0], gapSize: dash[1], ...ADDITIVE })
    : new LineBasicMaterial({ color: 0xffffff, opacity, ...ADDITIVE });
  const lines = new LineSegments(geometry, material);
  if (dash) lines.computeLineDistances();
  return lines;
}

export function flatten(points: readonly Vec3[]): number[] {
  const out: number[] = [];
  for (const p of points) out.push(p[0], p[1], p[2]);
  return out;
}
