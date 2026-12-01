import type { Constellation, ConstellationId, Thread, ThreadKind, Work } from "@/types/content";
import { partHref } from "@/lib/book/paths";
import { isoToDays } from "../sky/layout";
import { THREAD_LABELS, TYPE_LABELS, type SkySignal } from "../sky/meta";

/**
 * Posiciones del mapa estelar 3D. Función pura y determinista (sin reloj ni azar): la usan el servidor
 * y el cliente. Unidades del mundo: el centro es (0, 0, 0), el plano del disco es y = 0 y las alturas
 * van hacia arriba.
 */

export type Vec3 = readonly [number, number, number];

export interface MapStar {
  id: string;
  kind: "core" | "star" | "part";
  constellation: ConstellationId;
  title: string;
  typeLabel: string;
  dateLabel: string;
  dateIso?: string;
  /** Ruta interna sin basePath; null: parte aún no publicada o sin página */
  href: string | null;
  coverUrl?: string;
  ariaLabel: string;
  position: Vec3;
  /** 0–1 */
  brightness: number;
  unreleased: boolean;
  /** Solo las lunas: de qué núcleo cuelgan y cómo giran (ver `orbitPosition`) */
  orbit?: { coreId: string; radius: number; inclination: number; phase: number };
}

export interface MapArm {
  id: ConstellationId;
  name: string;
  facet: string;
  /** Música, Literatura o Proceso */
  area: string;
  /** Ángulo de arranque del brazo (radianes) */
  angle: number;
  labelPosition: Vec3;
  /** Punto que enmarca la cámara */
  focus: Vec3;
  focusRadius: number;
  /** Cronológico; incluye el núcleo si está en el brazo */
  starIds: string[];
  /** Polilínea que sigue la espiral del brazo, desde el centro por sus obras */
  line: Vec3[];
}

export interface MapThread {
  id: string;
  from: string;
  to: string;
  kind: ThreadKind;
  label: string;
  note?: string;
  /** Bézier cuadrática: origen, punto de control y destino; el arco sube sobre el plano */
  curve: readonly [Vec3, Vec3, Vec3];
}

export interface MapNebula {
  /** Alias neutro `nebulosa-N` */
  id: string;
  position: Vec3;
  image: 1 | 2;
  signal: SkySignal | null;
  href?: string;
}

export interface SkyMapData {
  stars: MapStar[];
  arms: MapArm[];
  threads: MapThread[];
  nebulas: MapNebula[];
  /** Radio del disco completo, para encuadrar */
  radius: number;
}

export interface MapNebulaInput {
  /** Alias neutro `nebulosa-N`: nunca el id ni el nombre de la era */
  id: string;
  signal: SkySignal | null;
  href?: string;
}

export interface SkyMapInput {
  constellations: Constellation[];
  /** Obras que pueden verse; las `hidden` se descartan aquí también */
  works: Work[];
  threads?: Thread[];
  nebulas?: MapNebulaInput[];
  /**
   * Partes ya publicadas de cada libro (id del libro → números). Sin esta tabla todas las partes
   * llevan su ruta, porque la página de lectura protege el contenido no publicado.
   */
  publishedParts?: Record<string, readonly number[]>;
}

/** Ángulo de arranque de cada brazo (el del boceto aceptado) */
const ARM_ANGLES: Record<ConstellationId, number> = { supernoba: -0.55, noba: 1.55, jabi: 3.65 };
const ARM_AREAS: Record<ConstellationId, string> = { supernoba: "Música", noba: "Literatura", jabi: "Proceso" };
/** Cuánto gira el brazo por unidad de distancia al centro */
const ARM_TWIST = 0.16;

/** Punto de la espiral compartida: a la distancia `r` del centro, sobre el brazo que arranca en `angle` */
export function armPoint(angle: number, r: number, y = 0): Vec3 {
  const a = angle + r * ARM_TWIST;
  return [Math.cos(a) * r, y, Math.sin(a) * r];
}

/** Posición de una luna en el instante `time` (segundos): órbita circular inclinada alrededor de su núcleo */
export function orbitPosition(
  corePosition: Vec3,
  orbit: { radius: number; inclination: number; phase: number },
  time: number,
): Vec3 {
  const a = orbit.phase + time * MOON_SPEED;
  const x = Math.cos(a) * orbit.radius;
  const z = Math.sin(a) * orbit.radius;
  // Giro alrededor del eje X: inclina el plano de la órbita
  const sin = Math.sin(orbit.inclination);
  const cos = Math.cos(orbit.inclination);
  return [corePosition[0] + x, corePosition[1] - z * sin, corePosition[2] + z * cos];
}

const MOON_SPEED = 0.06;
const MOON_INCLINATIONS = [0.28, -0.45, 0.62, -0.2];
/** Distancia de la primera obra de cada brazo */
const FIRST_RADIUS = 4.4;
/** Las obras más nuevas se alejan hasta este tramo extra; si no caben, el brazo se alarga */
const TIME_SPAN = 3.6;
const ARM_WIDTH = 0.6;
/** Con más obras que esto (sin contar el centro) el brazo se acomoda en carriles laterales */
const LANES_FROM = 4;
const LANE_GAP = 2.4;
/** Orden fijo de los brazos: la salida no depende del orden de las constelaciones de entrada */
const ARM_ORDER: ConstellationId[] = ["supernoba", "noba", "jabi"];
const HEIGHTS = [0.8, 1.6, 1.2, 2.0];
const MIN_RADIUS = 10;
const BRIGHTNESS_OLDEST = 0.45;
const BRIGHTNESS_UNRELEASED = 0.2;

const dateFormat = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function formatDate(iso: string): string {
  return dateFormat.format(new Date(`${iso}T00:00:00Z`));
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function vec(v: readonly [number, number, number]): Vec3 {
  return [round(v[0]), round(v[1]), round(v[2])];
}

/** Comparación simple (por unidades de código): igual en servidor y cliente, sin depender del idioma */
function cmp(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Cronológico; sin fecha al final; siempre desempata por id */
function byDate(a: Work, b: Work): number {
  if (a.releaseDate && b.releaseDate) return cmp(a.releaseDate, b.releaseDate) || cmp(a.id, b.id);
  if (a.releaseDate) return -1;
  if (b.releaseDate) return 1;
  return cmp(a.id, b.id);
}

/** Cuántas obras caben a lo ancho a la distancia `r` sin invadir el brazo vecino */
function lanesAt(r: number): number {
  return Math.max(1, Math.floor((2 * Math.max(0, 0.55 * r - 0.8)) / LANE_GAP) + 1);
}

const isBookCore = (w: Work) => w.type === "libro" && w.role === "nucleo";
const moonRadius = (index: number, centered: boolean) => (centered ? 1.5 : 1.1) + 0.3 * index;

/** Cuánto espacio libre pide una obra a su alrededor sobre el brazo (los núcleos, el de sus lunas) */
function footprint(w: Work, centered = false): number {
  if (!isBookCore(w) || !w.parts?.length) return 0.9;
  return moonRadius(w.parts.length - 1, centered) + 0.4;
}

/** Una obra con lunas va sola en su fila: sus lunas necesitan el espacio de los lados */
const hasMoons = (w: Work) => footprint(w) > 0.9;

/** Punto del brazo que arranca en `angle`: a la distancia `r`, con desvío lateral `lat` y altura `y` */
function armSpot(angle: number, r: number, lat: number, y: number): Vec3 {
  const base = armPoint(angle, r, y);
  const a = angle + r * ARM_TWIST;
  return vec([base[0] - Math.sin(a) * lat, y, base[2] + Math.cos(a) * lat]);
}

/** Separación mínima entre obras de brazos con carriles, además del espacio de las lunas */
const LANE_CLEARANCE = 1.9;

interface Placed {
  work: Work;
  r: number;
  lat: number;
  y: number;
}

export function layoutSkyMap(input: SkyMapInput): SkyMapData {
  const works = input.works.filter((w) => !w.hidden);
  const armIds = new Set(input.constellations.map((c) => c.id).filter((id) => id in ARM_ANGLES));
  const visible = works.filter((w) => armIds.has(w.constellation));

  const days = visible.filter((w) => w.releaseDate).map((w) => isoToDays(w.releaseDate as string));
  const minDay = days.reduce((m, d) => Math.min(m, d), Infinity);
  const maxDay = days.reduce((m, d) => Math.max(m, d), -Infinity);
  const timeOf = (w: Work) =>
    w.releaseDate && maxDay > minDay ? (isoToDays(w.releaseDate) - minDay) / (maxDay - minDay) : 1;

  // El primer libro núcleo por fecha es el centro; los demás entran a su brazo
  const center = visible.filter(isBookCore).sort(byDate)[0];

  const stars: MapStar[] = [];
  const arms: MapArm[] = [];
  /** Lo ya colocado y cuánto espacio pide cada cosa a su alrededor (lunas incluidas) */
  const occupied: { at: Vec3; reach: number }[] = [];
  let maxR = 0;

  const brightnessOf = (w: Work) =>
    w.releaseDate ? round(BRIGHTNESS_OLDEST + timeOf(w) * (1 - BRIGHTNESS_OLDEST)) : BRIGHTNESS_UNRELEASED;

  const constellationName = new Map(input.constellations.map((c) => [c.id, c.name]));

  function makeStar(w: Work, kind: "core" | "star", position: Vec3): MapStar {
    const dateLabel = w.releaseDate ? formatDate(w.releaseDate) : "por publicar";
    const typeLabel = TYPE_LABELS[w.type];
    const name = constellationName.get(w.constellation) ?? w.constellation;
    return {
      id: w.id,
      kind,
      constellation: w.constellation,
      title: w.title,
      typeLabel,
      dateLabel,
      ...(w.releaseDate ? { dateIso: w.releaseDate } : {}),
      href: w.href,
      ...(w.coverUrl ? { coverUrl: w.coverUrl } : {}),
      ariaLabel: `${w.title} — ${name}, ${typeLabel.toLowerCase()}, ${dateLabel}`,
      position,
      brightness: kind === "core" && w === center ? 1 : brightnessOf(w),
      unreleased: !w.releaseDate,
    };
  }

  function makeMoons(book: Work, corePosition: Vec3, centered: boolean): MapStar[] {
    const parts = [...(book.parts ?? [])].sort((a, b) => a.number - b.number);
    const published = input.publishedParts?.[book.id];
    return parts.map((p, i) => {
      const open = !published || published.includes(p.number);
      const orbit = {
        coreId: book.id,
        radius: moonRadius(i, centered),
        inclination: MOON_INCLINATIONS[i % MOON_INCLINATIONS.length],
        phase: round(i * 1.65 + 0.4),
      };
      const dateLabel = formatDate(p.releaseDate);
      const title = p.title;
      return {
        id: `${book.id}-parte-${p.number}`,
        kind: "part" as const,
        constellation: book.constellation,
        title,
        typeLabel: `Parte ${p.number}`,
        dateLabel,
        dateIso: p.releaseDate,
        href: open ? partHref(book.id, p.number) : null,
        ariaLabel: `${title} — parte ${p.number} de ${book.title}, ${open ? dateLabel : `se publica el ${dateLabel}`}`,
        position: vec(orbitPosition(corePosition, orbit, 0)),
        brightness: open ? 0.6 : 0.3,
        unreleased: !open,
        orbit,
      };
    });
  }

  const centerRadius = center?.parts?.length ? moonRadius(center.parts.length - 1, true) + 0.4 : 0;

  if (center) occupied.push({ at: [0, 0, 0], reach: centerRadius });
  const byConstellation = new Map(input.constellations.map((c) => [c.id, c]));

  for (const armId of ARM_ORDER) {
    const c = byConstellation.get(armId);
    if (!c) continue;
    const angle = ARM_ANGLES[c.id];
    const own = visible.filter((w) => w.constellation === c.id && w !== center).sort(byDate);
    const hasCenter = center?.constellation === c.id;
    const lanes = own.length > LANES_FROM;

    // Distancia al centro: el tiempo la fija y la holgura la corrige para que nada se enlace
    const placed: Placed[] = [];
    /** Puntos por los que pasa la línea del brazo */
    const knots: { r: number; y: number; lat: number }[] = [{ r: 0, y: 0, lat: 0 }];
    const firstFloor = (w: Work) => Math.max(FIRST_RADIUS, hasCenter ? centerRadius + footprint(w) + 0.5 : 0);

    if (!lanes) {
      let prev: Work | undefined;
      let prevR = 0;
      own.forEach((w, i) => {
        const wanted = FIRST_RADIUS + timeOf(w) * TIME_SPAN;
        const floor = prev === undefined ? firstFloor(w) : prevR + footprint(prev) + footprint(w) + 0.4;
        const r = Math.max(wanted, floor);
        const item = { work: w, r, lat: (i % 2 === 0 ? 1 : -1) * ARM_WIDTH, y: HEIGHTS[i % HEIGHTS.length] };
        placed.push(item);
        knots.push({ r: item.r, y: item.y, lat: item.lat });
        prev = w;
        prevR = r;
      });
    } else {
      // Filas hacia afuera (avance cronológico); cada fila reparte sus obras a lo ancho del brazo
      let prevR = 0;
      let prevFoot = 0;
      for (let i = 0; i < own.length; ) {
        const w = own[i];
        const wanted = FIRST_RADIUS + timeOf(w) * TIME_SPAN;
        const floor = i === 0 ? firstFloor(w) : prevR + prevFoot + footprint(w) + 0.4;
        let r = Math.max(wanted, floor);
        const row = [w];
        if (!hasMoons(w)) {
          const capacity = lanesAt(r);
          while (row.length < capacity && i + row.length < own.length && !hasMoons(own[i + row.length])) {
            row.push(own[i + row.length]);
          }
        }
        const rowY = row.map((_, j) => HEIGHTS[(i + j) % HEIGHTS.length]);
        const latOf = (j: number) => (j - (row.length - 1) / 2) * LANE_GAP;
        // Si la fila cae sobre algo ya colocado (la espiral da vueltas), se corre hacia afuera
        const blocked = (at: number) =>
          row.some((item, j) => {
            const spot = armSpot(angle, at, latOf(j), rowY[j]);
            const reach = footprint(item) > 0.9 ? footprint(item) : 0;
            return occupied.some(
              (o) =>
                Math.hypot(spot[0] - o.at[0], spot[1] - o.at[1], spot[2] - o.at[2]) <
                LANE_CLEARANCE + Math.max(reach, o.reach),
            );
          });
        for (let tries = 0; tries < 400 && blocked(r); tries++) r += 0.25;
        row.forEach((item, j) => {
          placed.push({ work: item, r, lat: latOf(j), y: rowY[j] });
          occupied.push({ at: armSpot(angle, r, latOf(j), rowY[j]), reach: footprint(item) > 0.9 ? footprint(item) : 0 });
        });
        // La línea sigue el eje del brazo, sin zigzaguear entre carriles
        knots.push({ r, y: rowY.reduce((a, b) => a + b, 0) / rowY.length, lat: 0 });
        prevR = r;
        prevFoot = footprint(w);
        i += row.length;
      }
    }

    const armStars: MapStar[] = [];
    if (hasCenter && center) armStars.push(makeStar(center, "core", [0, 0, 0]));
    let extent = 0;
    let halfWidth = 0;
    for (const p of placed) {
      const position = armSpot(angle, p.r, p.lat, p.y);
      if (!lanes) occupied.push({ at: position, reach: footprint(p.work) > 0.9 ? footprint(p.work) : 0 });
      armStars.push(makeStar(p.work, isBookCore(p.work) ? "core" : "star", position));
      extent = Math.max(extent, Math.hypot(position[0], position[2]));
      halfWidth = Math.max(halfWidth, Math.abs(p.lat));
    }
    maxR = Math.max(maxR, extent);

    // Línea del brazo: interpola altura y desvío entre sus puntos, en orden de distancia
    const endR = knots[knots.length - 1].r || 6;
    const line: Vec3[] = [];
    if (placed.length === 0) knots.push({ r: endR, y: 1, lat: 0 });
    for (let k = 0; k < knots.length - 1; k++) {
      const a = knots[k];
      const b = knots[k + 1];
      const steps = Math.max(2, Math.ceil((b.r - a.r) / 0.5));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const u = t * t * (3 - 2 * t);
        const r = a.r + (b.r - a.r) * t;
        const y = a.y + (b.y - a.y) * u;
        const lat = a.lat + (b.lat - a.lat) * u;
        const ang = angle + r * ARM_TWIST;
        const p = armPoint(angle, r, y);
        line.push(vec([p[0] - Math.sin(ang) * lat, y, p[2] + Math.cos(ang) * lat]));
      }
    }
    const last = knots[knots.length - 1];
    const lastAng = angle + last.r * ARM_TWIST;
    const lastP = armPoint(angle, last.r, last.y);
    line.push(vec([lastP[0] - Math.sin(lastAng) * last.lat, last.y, lastP[2] + Math.cos(lastAng) * last.lat]));

    // Encuadre: el brazo del centro, desde el centro; los demás, la mitad del tramo ocupado
    const firstR = placed.length === 0 ? 0 : placed.reduce((m, p) => Math.min(m, p.r), Infinity) - 1;
    const midR = placed.length ? (firstR + endR) / 2 : endR;
    stars.push(...armStars);
    arms.push({
      id: c.id,
      name: c.name,
      facet: c.facet,
      area: ARM_AREAS[c.id],
      angle,
      labelPosition: vec(armPoint(angle, Math.max(hasCenter ? 6.6 : 9.9, endR + 2.2), 0.5)),
      focus: hasCenter ? [0, 0, 0] : vec(armPoint(angle, midR, 1)),
      focusRadius: round(
        hasCenter ? 11.5 + 0.6 * Math.max(0, extent - 4) : Math.max(11.5, (endR - firstR) / 2 + 8 + halfWidth),
      ),
      starIds: armStars.map((s) => s.id),
      line,
    });
  }

  // Lunas: después de los brazos, en el orden de sus núcleos y con las partes por número
  const byWorkId = new Map(visible.map((w) => [w.id, w]));
  for (const core of stars.filter((s) => s.kind === "core")) {
    const book = byWorkId.get(core.id);
    if (book?.parts?.length) stars.push(...makeMoons(book, core.position, book === center));
  }

  const diskRadius = Math.max(MIN_RADIUS, maxR + 2);

  // Nebulosas: en los huecos entre brazos, a distinta distancia y altura, lejos unas de otras
  const gaps = ARM_ORDER.filter((id) => armIds.has(id)).map((id) => ARM_ANGLES[id]).sort((a, b) => a - b);
  const slotAngles = gaps.map((a, i) => (a + (gaps[(i + 1) % gaps.length] + (i + 1 === gaps.length ? Math.PI * 2 : 0))) / 2);
  const nebulas: MapNebula[] = (input.nebulas ?? []).map((n, i) => {
    // La primera va al fondo de la vista inicial (hueco entre noba y Jabi): ahí no tapa ningún brazo
    const slot = slotAngles.length ? slotAngles[(i + 1) % slotAngles.length] : 0;
    const r = diskRadius * 0.85 + Math.floor(i / Math.max(1, slotAngles.length)) * 3.2;
    const p = armPoint(slot, r, 4.6 + (i % 2) * 0.8);
    return {
      id: n.id,
      position: vec(p),
      image: ((i % 2) + 1) as 1 | 2,
      signal: n.signal,
      ...(n.href ? { href: n.href } : {}),
    };
  });
  const nebulaReach = nebulas.reduce((m, n) => Math.max(m, Math.hypot(n.position[0], n.position[2]) + 1.5), 0);

  // Hilos: solo entre obras visibles; cada hilo del mismo par toma otro arco
  const byId = new Map(stars.filter((s) => s.kind !== "part").map((s) => [s.id, s]));
  const perPair = new Map<string, number>();
  const OFFSETS = [0, 0.2, -0.2, 0.36, -0.36];
  const threads: MapThread[] = [];
  const orderedThreads = [...(input.threads ?? [])].sort(
    (x, y) => cmp(x.id, y.id) || cmp(x.from, y.from) || cmp(x.to, y.to) || cmp(x.kind, y.kind),
  );
  for (const t of orderedThreads) {
    const a = byId.get(t.from);
    const b = byId.get(t.to);
    if (!a || !b || a === b) continue;
    const pair = [t.from, t.to].sort(cmp).join("|");
    const index = perPair.get(pair) ?? 0;
    perPair.set(pair, index + 1);

    const [ax, ay, az] = a.position;
    const [bx, by, bz] = b.position;
    const dx = bx - ax;
    const dz = bz - az;
    const dist = Math.hypot(dx, by - ay, dz) || 1;
    const flat = Math.hypot(dx, dz) || 1;
    // Perpendicular horizontal, con signo según el sentido origen → destino
    const side = OFFSETS[index % OFFSETS.length] * dist;
    const lift = 1.2 + dist * 0.25 + 0.8 * index;
    threads.push({
      id: t.id,
      from: t.from,
      to: t.to,
      kind: t.kind,
      label: THREAD_LABELS[t.kind],
      ...(t.note ? { note: t.note } : {}),
      curve: [
        a.position,
        vec([(ax + bx) / 2 + (-dz / flat) * side, (ay + by) / 2 + lift, (az + bz) / 2 + (dx / flat) * side]),
        b.position,
      ],
    });
  }

  return {
    stars,
    arms,
    threads,
    nebulas,
    radius: round(Math.max(diskRadius, nebulaReach)),
  };
}
