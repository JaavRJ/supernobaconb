import { Group, LineLoop, LineBasicMaterial, Sprite, SpriteMaterial, Vector3 } from "three";
import type { Texture } from "three";
import type { ConstellationId, ThreadKind } from "@/types/content";
import { withBasePath } from "@/lib/base-path";
import { orbitPosition, type MapStar, type SkyMapData, type Vec3 } from "../layout3d";
import type { ScreenPoint } from "../contract";
import { ADDITIVE, WARM, circlePoints, flatten, geometryFrom, polyline, segments } from "./helpers";
import { loadAlphaTexture } from "./textures";

/** Una capa dibujada de una estrella, luna o nebulosa */
interface Piece {
  sprite: Sprite;
  sx: number;
  sy: number;
  opacity: number;
}

/** Algo que se puede elegir en el mapa; su `point` se reutiliza en cada cuadro */
export interface Body {
  id: string;
  position: Vector3;
  pieces: Piece[];
  /** Radio en el mundo de lo dibujado, para separar la etiqueta */
  size: number;
  /** Cuánto crece al elegirla / al pasar el ratón */
  boost: { selected: number; hover: number };
  moon?: { core: Vec3; orbit: NonNullable<MapStar["orbit"]> };
  point: ScreenPoint;
}

export interface LookState {
  selected: string | null;
  hover: string | null;
  arm: ConstellationId | null;
}

interface ThreadNode {
  from: string;
  to: string;
  kind: ThreadKind;
  line: ReturnType<typeof polyline>;
}

export interface Bodies {
  group: Group;
  stars: Map<string, Body>;
  nebulas: Map<string, Body>;
  /** Mueve las lunas a su lugar en el instante `time` (segundos) */
  placeMoons: (time: number) => void;
  /** Ajusta brillos, tamaños e hilos según la selección, el hover y el brazo enmarcado */
  applyLook: (look: LookState) => void;
  /** Empieza a cargar las imágenes; `onChange` avisa cuando llega una. Devuelve cómo cancelarlas */
  loadImages: (onChange: () => void) => () => void;
}

/** Cómo se traza cada tipo de hilo: continuo o con guiones [trazo, hueco] en unidades del mundo */
const THREAD_STYLE: Record<ThreadKind, { color: number; dash?: readonly [number, number]; rest: number }> = {
  inspira: { color: WARM, rest: 0.45 },
  continua: { color: 0xffffff, rest: 0.26 },
  construye: { color: 0xffffff, dash: [0.36, 0.16], rest: 0.24 },
  "comparte-universo": { color: 0xffffff, dash: [0.9, 0.24], rest: 0.24 },
  guino: { color: 0xffffff, dash: [0.07, 0.17], rest: 0.24 },
};

const THREAD_DIM = 0.08;
const THREAD_LIT = 0.95;
const ARM_REST = 0.42;
const ARM_LIT = 0.9;
const ARM_DIM = 0.12;
const STAR_IMAGE = "/brand/estrella.jpg";

/** Capa que espera una imagen: la estrella-brújula (alfa por brillo) o una nebulosa (color premultiplicado) */
interface Waiting {
  material: SpriteMaterial;
  piece: Piece;
  height: number;
  nebula: boolean;
}

function isCenter(star: MapStar): boolean {
  return star.kind === "core" && star.position[0] === 0 && star.position[1] === 0 && star.position[2] === 0;
}

function newPoint(): ScreenPoint {
  return { x: 0, y: 0, visible: false, radius: 0 };
}

export function createBodies(data: SkyMapData, glow: Texture, dottedRing: Texture): Bodies {
  const group = new Group();
  const stars = new Map<string, Body>();
  const nebulas = new Map<string, Body>();
  const moons: Body[] = [];
  const threads: ThreadNode[] = [];
  const armLines = new Map<ConstellationId, ReturnType<typeof polyline>>();
  const pending = new Map<string, Waiting[]>();

  const wait = (path: string, item: Waiting) => {
    const list = pending.get(path) ?? [];
    list.push(item);
    pending.set(path, list);
  };
  const addPiece = (body: Body, material: SpriteMaterial, sx: number, sy: number, opacity: number): Piece => {
    const sprite = new Sprite(material);
    sprite.scale.set(sx, sy, 1);
    sprite.position.copy(body.position);
    group.add(sprite);
    const piece = { sprite, sx, sy, opacity };
    body.pieces.push(piece);
    return piece;
  };
  const halo = (map: Texture, color: number, opacity: number) =>
    new SpriteMaterial({ map, color, opacity, ...ADDITIVE });

  const positions = new Map<string, Vec3>(data.stars.map((s) => [s.id, s.position]));
  const drops: number[] = [];
  const marks: number[] = [];

  for (const star of data.stars) {
    const body: Body = {
      id: star.id,
      position: new Vector3(...star.position),
      pieces: [],
      size: 0.3,
      boost: { selected: 1.5, hover: 1.3 },
      point: newPoint(),
    };

    if (star.kind === "core") {
      // Estrella-brújula con resplandor; el del centro es cálido, los demás núcleos van más chicos y blancos
      const center = isCenter(star);
      const height = center ? 2.72 : 1.4;
      const glowSize = center ? 6.5 : 2.6;
      const glowOpacity = center ? 0.42 : 0.3;
      body.boost = { selected: 1.12, hover: 1.06 };
      body.size = height * 0.5;
      addPiece(body, halo(glow, center ? WARM : 0xffffff, glowOpacity), glowSize, glowSize, glowOpacity);
      // La imagen llega después; mientras tanto (o si falla) queda solo el halo. El mapa provisional no se ve:
      // evita compilar un shader sin textura que luego no se usa
      const material = new SpriteMaterial({ map: glow, color: 0xffffff, opacity: 1, ...ADDITIVE });
      const piece = addPiece(body, material, height * 0.92, height, 1);
      piece.sprite.visible = false;
      wait(STAR_IMAGE, { material, piece, height, nebula: false });
    } else if (star.unreleased) {
      // Sin publicar: aro punteado tenue, sin brillo
      addPiece(body, halo(dottedRing, 0xffffff, 0.5), 0.55, 0.55, 0.5);
    } else if (star.kind === "part") {
      const opacity = 0.5 + star.brightness * 0.5;
      addPiece(body, halo(glow, 0xffffff, opacity), 0.65, 0.65, opacity);
      body.size = 0.2;
    } else {
      const scale = 0.9 + star.brightness * 0.9;
      const opacity = 0.5 + star.brightness * 0.5;
      addPiece(body, halo(glow, 0xffffff, opacity), scale, scale, opacity);
      body.size = scale * 0.3;
    }

    if (star.kind === "part" && star.orbit) {
      const core = positions.get(star.orbit.coreId);
      if (core) {
        body.moon = { core, orbit: star.orbit };
        moons.push(body);
        // Órbita: círculo inclinado en torno a su núcleo (la misma regla que `orbitPosition`)
        const ring = new LineLoop(
          geometryFrom(circlePoints(star.orbit.radius, 120)),
          new LineBasicMaterial({ color: 0xffffff, opacity: 0.12, ...ADDITIVE }),
        );
        ring.position.set(core[0], core[1], core[2]);
        ring.rotation.x = star.orbit.inclination;
        group.add(ring);
      }
    }

    // Hilo vertical y marca sobre el plano: dónde cae cada obra
    if (star.kind !== "part" && star.position[1] > 0.05) {
      const [x, y, z] = star.position;
      drops.push(x, y, z, x, 0, z);
      for (let i = 0; i < 24; i++) {
        const a0 = (i / 24) * Math.PI * 2;
        const a1 = ((i + 1) / 24) * Math.PI * 2;
        marks.push(x + Math.cos(a0) * 0.22, 0, z + Math.sin(a0) * 0.22, x + Math.cos(a1) * 0.22, 0, z + Math.sin(a1) * 0.22);
      }
    }
    stars.set(star.id, body);
  }
  if (drops.length) group.add(segments(drops, 0.3, [0.1, 0.1]), segments(marks, 0.4));

  for (const nebula of data.nebulas) {
    const body: Body = {
      id: nebula.id,
      position: new Vector3(...nebula.position),
      pieces: [],
      size: 3.4,
      boost: { selected: 1.1, hover: 1.05 },
      point: newPoint(),
    };
    // Sin imagen queda una nube tenue; si llega, su textura toma el lugar
    const material = new SpriteMaterial({ map: glow, color: 0x9aa3b8, opacity: 0.3, ...ADDITIVE });
    const piece = addPiece(body, material, 9, 5.7, 0.3);
    wait(`/brand/nebulosa-${nebula.image}.webp`, { material, piece, height: 0, nebula: true });
    nebulas.set(nebula.id, body);
  }

  for (const t of data.threads) {
    const style = THREAD_STYLE[t.kind];
    const [a, b, c] = t.curve;
    const samples: number[] = [];
    for (let i = 0; i <= 90; i++) {
      const u = i / 90;
      const w0 = (1 - u) * (1 - u);
      const w1 = 2 * (1 - u) * u;
      const w2 = u * u;
      samples.push(
        w0 * a[0] + w1 * b[0] + w2 * c[0],
        w0 * a[1] + w1 * b[1] + w2 * c[1],
        w0 * a[2] + w1 * b[2] + w2 * c[2],
      );
    }
    const line = polyline(samples, style.rest, { color: style.color, dash: style.dash });
    group.add(line);
    threads.push({ from: t.from, to: t.to, kind: t.kind, line });
  }

  for (const arm of data.arms) {
    if (arm.line.length < 2) continue;
    const line = polyline(flatten(arm.line), ARM_REST);
    group.add(line);
    armLines.set(arm.id, line);
  }

  const selectable = [...stars.values(), ...nebulas.values()];

  return {
    group,
    stars,
    nebulas,
    placeMoons: (time) => {
      for (const moon of moons) {
        if (!moon.moon) continue;
        const p = orbitPosition(moon.moon.core, moon.moon.orbit, time);
        moon.position.set(p[0], p[1], p[2]);
        for (const piece of moon.pieces) piece.sprite.position.copy(moon.position);
      }
    },
    applyLook: ({ selected, hover, arm }) => {
      for (const body of selectable) {
        const k = body.id === selected ? body.boost.selected : body.id === hover ? body.boost.hover : 1;
        for (const piece of body.pieces) {
          piece.sprite.scale.set(piece.sx * k, piece.sy * k, 1);
          piece.sprite.material.opacity = k > 1 ? Math.min(1, piece.opacity * 1.35) : piece.opacity;
        }
      }
      const dimOthers = selected !== null || arm !== null;
      for (const t of threads) {
        const touches = t.from === selected || t.to === selected || t.from === hover || t.to === hover;
        t.line.material.opacity = touches ? THREAD_LIT : dimOthers ? THREAD_DIM : THREAD_STYLE[t.kind].rest;
      }
      for (const [id, line] of armLines) {
        line.material.opacity = arm === id ? ARM_LIT : arm ? ARM_DIM : ARM_REST;
      }
    },
    loadImages: (onChange) => {
      const cancels: (() => void)[] = [];
      for (const [path, targets] of pending) {
        const nebula = targets[0].nebula;
        cancels.push(
          loadAlphaTexture(withBasePath(path), nebula ? "nebula" : "star", (texture, aspect) => {
            for (const target of targets) {
              target.material.map = texture;
              target.material.color.setHex(0xffffff);
              target.material.premultipliedAlpha = target.nebula;
              target.material.needsUpdate = true;
              if (target.nebula) {
                target.piece.opacity = 0.6;
              } else {
                target.piece.sx = target.height * aspect;
                target.piece.sprite.visible = true;
              }
            }
            onChange();
          }),
        );
      }
      return () => cancels.forEach((cancel) => cancel());
    },
  };
}
