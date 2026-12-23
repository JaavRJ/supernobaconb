import { Float32BufferAttribute, Group, BufferGeometry, Points, PointsMaterial } from "three";
import type { Texture } from "three";
import { armPoint, type SkyMapData } from "../layout3d";
import { ADDITIVE } from "./helpers";
import { pause } from "../pause";
import { createRandom } from "./random";

type Particle = readonly [position: readonly [number, number, number], color: readonly [number, number, number]];

function points(count: number, make: () => Particle, size: number, opacity: number, map: Texture): Points {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const [p, c] = make();
    positions.set(p, i * 3);
    colors.set(c, i * 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return new Points(geometry, new PointsMaterial({ map, size, vertexColors: true, opacity, ...ADDITIVE }));
}

/** Polvo en tres brazos sobre la misma espiral que las obras, bulbo cálido y fondo de estrellas; cede el hilo entre capas */
export async function createGalaxy(data: SkyMapData, narrow: boolean, glow: Texture): Promise<Group> {
  const group = new Group();
  const random = createRandom(7);
  // Suma de tres azares: campana suave en torno a cero
  const gauss = () => (random() + random() + random() - 1.5) * 1.15;
  const span = Math.max(10, data.radius);
  const arms = data.arms;

  const dust = (spread: number) => (): Particle => {
    const arm = arms[Math.floor(random() * arms.length)];
    const r = 0.5 + Math.pow(random(), 0.8) * span;
    const sp = (0.35 + r * 0.1) * spread;
    const core = Math.max(0, 1 - r / 4);
    const light = 0.3 + random() * 0.6;
    const base = armPoint(arm.angle, r, gauss() * (0.16 + 0.5 * core));
    return [
      [base[0] + gauss() * sp, base[1], base[2] + gauss() * sp],
      [light * (0.72 + 0.28 * core), light * (0.8 + 0.06 * core), light * (1 - 0.3 * core)],
    ];
  };

  if (arms.length > 0) {
    group.add(points(narrow ? 5000 : 11000, dust(0.8), narrow ? 0.42 : 0.24, 0.95, glow));
    await pause();
    group.add(points(narrow ? 500 : 1000, dust(1.1), 1.5, 0.085, glow));
    await pause();
  }

  // Bulbo del centro
  group.add(
    points(
      2200,
      (): Particle => {
        const r = Math.pow(random(), 1.4) * 3.4;
        const a = random() * Math.PI * 2;
        return [[Math.cos(a) * r, gauss() * 0.35, Math.sin(a) * r], [0.8, 0.66, 0.43]];
      },
      0.24,
      0.5,
      glow,
    ),
  );

  await pause();

  // Fondo: estrellas lejanas en una esfera alrededor de todo
  group.add(
    points(
      900,
      (): Particle => {
        const u = random() * 2 - 1;
        const a = random() * Math.PI * 2;
        const s = Math.sqrt(1 - u * u);
        const r = 35 + random() * 25;
        const l = 0.3 + random() * 0.7;
        return [[Math.cos(a) * s * r, u * r, Math.sin(a) * s * r], [l, l, l]];
      },
      0.45,
      0.8,
      glow,
    ),
  );
  return group;
}
