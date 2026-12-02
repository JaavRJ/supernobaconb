import { Group, LineLoop, LineBasicMaterial } from "three";
import { ADDITIVE, circlePoints, geometryFrom, segments } from "./helpers";

/** Inclinación (x, z) y holgura de cada aro, y su velocidad de giro lento (rad/s) */
const RINGS = [
  { tilt: [0, 0], scale: 1.06, spin: 0, opacity: 0.34, ticks: 0.36 },
  { tilt: [1.12, 0.3], scale: 1.1, spin: 0.012, opacity: 0.24, ticks: 0.2 },
  { tilt: [-1.25, 0.75], scale: 1.14, spin: -0.009, opacity: 0.24, ticks: 0.2 },
] as const;

export interface Astrolabe {
  group: Group;
  /** Gira los aros inclinados un poco (`dt` en segundos) */
  spin: (dt: number) => void;
}

/** Tres aros finos con marcas de grados, escalados al radio del disco, y dos círculos tenues en el plano */
export function createAstrolabe(radius: number): Astrolabe {
  const group = new Group();
  const rotating: { ring: Group; speed: number }[] = [];

  for (const spec of RINGS) {
    const r = radius * spec.scale;
    const ring = new Group();
    ring.add(new LineLoop(geometryFrom(circlePoints(r, 180)), new LineBasicMaterial({ color: 0xffffff, opacity: spec.opacity, ...ADDITIVE })));

    // Una marca cada 3 grados; cada 30, una más larga
    const ticks: number[] = [];
    for (let i = 0; i < 120; i++) {
      const a = (i / 60) * Math.PI;
      const len = (i % 10 ? 0.14 : 0.42) * Math.max(1, radius / 10);
      ticks.push(Math.cos(a) * r, 0, Math.sin(a) * r, Math.cos(a) * (r + len), 0, Math.sin(a) * (r + len));
    }
    ring.add(segments(ticks, spec.ticks));

    ring.rotation.set(spec.tilt[0], 0, spec.tilt[1]);
    group.add(ring);
    if (spec.spin) rotating.push({ ring, speed: spec.spin });
  }

  for (const f of [0.33, 0.66]) {
    group.add(
      new LineLoop(geometryFrom(circlePoints(radius * f, 120)), new LineBasicMaterial({ color: 0xffffff, opacity: 0.07, ...ADDITIVE })),
    );
  }

  return {
    group,
    spin: (dt) => {
      for (const r of rotating) r.ring.rotation.y += dt * r.speed;
    },
  };
}
