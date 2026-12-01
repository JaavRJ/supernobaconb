"use client";

import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, type Ref } from "react";
import type { ConstellationId } from "@/types/content";
import type { SceneFrame } from "./contract";
import type { MapArm, MapStar, SkyMapData } from "./layout3d";
import styles from "./SkyMapView.module.css";

/** Lo que la escena le pide a la capa en cada cuadro */
export interface LabelsHandle {
  update: (frame: SceneFrame) => void;
}

interface StarLabelsProps {
  ref: Ref<LabelsHandle>;
  data: SkyMapData;
  /** Brazos en el orden de los controles: Música, Literatura, Proceso */
  arms: readonly MapArm[];
  arm: ConstellationId | null;
  selected: string | null;
  /** Obras unidas por un hilo con la seleccionada */
  connected: ReadonlySet<string>;
  /** Lunas cuyo texto se muestra */
  shownMoons: ReadonlySet<string>;
  /** Con la lista abierta la capa entera queda inerte */
  inert: boolean;
  onSelect: (id: string, origin: HTMLElement) => void;
  onHover: (id: string | null) => void;
  /** Se enfocó con teclado algo que no se ve: pide enmarcarlo sin cambiar el brazo activo */
  onReveal: (id: string, arm: ConstellationId | null) => void;
  /** El foco salió de una etiqueta: la vista vuelve a la del estado */
  onRevealEnd: () => void;
}

interface Item {
  id: string;
  kind: "core" | "star" | "part" | "nebula";
  constellation: ConstellationId | null;
  /** Es el núcleo del centro: su texto va debajo */
  center: boolean;
  brightness: number;
  label: string;
  text: string;
  orbitCore: string | null;
}

/** Estado de dibujo de un botón; vive fuera de React para escribirlo en cada cuadro sin renderizar */
interface Rec {
  el: HTMLButtonElement;
  text: HTMLElement | null;
  textW: number;
  textH: number;
  size: number;
  tx: number;
  ty: number;
  /** Centro en pantalla del último cuadro */
  x: number;
  y: number;
  off: boolean;
  side: "right" | "left" | "below";
  shift: number;
  textOff: boolean;
}

interface ArmRec {
  el: HTMLElement;
  tx: number;
  ty: number;
  off: boolean;
}

const MIN_SIZE = 44;
const MAX_SIZE = 96;
/** Cada cuánto se recalcula qué textos caben (ms) */
const RESOLVE_EVERY_MS = 120;
const TEXT_GAP = 2;
const EDGE = 6;
const CLEARANCE = 4;

/** El núcleo crece más: su texto va debajo y no debe caer sobre la estrella */
const MAX_CORE_SIZE = 280;
const ARM_EDGE = 62;

const sizeFor = (radius: number, core: boolean) => Math.min(core ? MAX_CORE_SIZE : MAX_SIZE, Math.max(MIN_SIZE, Math.round(radius / 2) * 4));

type Rect = [number, number, number, number];
const overlaps = (a: Rect, b: Rect) =>
  a[0] < b[2] + CLEARANCE && a[2] + CLEARANCE > b[0] && a[1] < b[3] + CLEARANCE && a[3] + CLEARANCE > b[1];

function setTextOff(rec: Rec, off: boolean) {
  if (rec.textOff === off) return;
  rec.textOff = off;
  if (off) rec.el.dataset.text = "off";
  else delete rec.el.dataset.text;
}

/** Orden del DOM: el centro y sus lunas, luego Música, Literatura y Proceso (cronológico) y al final las nebulosas */
function buildItems(data: SkyMapData, arms: readonly MapArm[]): Item[] {
  const moonsOf = new Map<string, MapStar[]>();
  for (const s of data.stars) {
    if (s.kind === "part" && s.orbit) moonsOf.set(s.orbit.coreId, [...(moonsOf.get(s.orbit.coreId) ?? []), s]);
  }
  const byId = new Map(data.stars.map((s) => [s.id, s]));
  const center = data.stars.find((s) => s.kind === "core" && s.position.every((v) => v === 0));
  const items: Item[] = [];
  const placed = new Set<string>();

  const push = (s: MapStar) => {
    if (placed.has(s.id)) return;
    placed.add(s.id);
    items.push({
      id: s.id,
      kind: s.kind,
      constellation: s.constellation,
      center: s === center,
      brightness: s.brightness,
      label: s.ariaLabel,
      text: s.title,
      orbitCore: s.orbit?.coreId ?? null,
    });
    for (const moon of moonsOf.get(s.id) ?? []) push(moon);
  };

  if (center) push(center);
  for (const a of arms) {
    for (const id of a.starIds) {
      const s = byId.get(id);
      if (s) push(s);
    }
  }
  for (const s of data.stars) push(s);
  for (const n of data.nebulas) {
    items.push({
      id: n.id,
      kind: "nebula",
      constellation: null,
      center: false,
      brightness: 0.3,
      label: "Una nebulosa. Ver señal",
      text: "Una nebulosa",
      orbitCore: null,
    });
  }
  return items;
}

/**
 * Un botón real del DOM por estrella, luna y nebulosa. Su posición se escribe directo en `style.transform`
 * desde la escena (sin estado de React por cuadro); los anchos de texto se miden aparte, no por cuadro.
 */
export function StarLabels({
  ref,
  data,
  arms,
  arm,
  selected,
  connected,
  shownMoons,
  inert,
  onSelect,
  onHover,
  onReveal,
  onRevealEnd,
}: StarLabelsProps) {
  const items = useMemo(() => buildItems(data, arms), [data, arms]);
  const itemsRef = useRef<Item[]>(items);
  const layerRef = useRef<HTMLDivElement>(null);
  const recs = useRef(new Map<string, Rec>());
  const armRecs = useRef(new Map<string, ArmRec>());
  const box = useRef({ w: 0, h: 0 });
  const latest = useRef<{ selected: string | null; shownMoons: ReadonlySet<string>; hover: string | null }>({
    selected: null,
    shownMoons: new Set(),
    hover: null,
  });
  const dirty = useRef(true);
  const lastResolve = useRef(0);

  const selectedCore = useMemo(() => {
    const star = selected ? data.stars.find((s) => s.id === selected) : undefined;
    return star ? (star.orbit?.coreId ?? star.id) : null;
  }, [data, selected]);

  const registerLabel = useCallback((el: HTMLButtonElement | null) => {
    const id = el?.dataset.id;
    if (!el || !id) return;
    const text = el.firstElementChild instanceof HTMLElement ? el.firstElementChild : null;
    recs.current.set(id, {
      el,
      text,
      textW: 0,
      textH: 20,
      size: MIN_SIZE,
      tx: 0,
      ty: 0,
      x: 0,
      y: 0,
      off: true,
      side: "right",
      shift: 0,
      textOff: false,
    });
    return () => {
      recs.current.delete(id);
    };
  }, []);

  const registerArm = useCallback((el: HTMLElement | null) => {
    const id = el?.dataset.id;
    if (!el || !id) return;
    armRecs.current.set(id, { el, tx: 0, ty: 0, off: true });
    return () => {
      armRecs.current.delete(id);
    };
  }, []);

  /** Mide los textos y el lienzo: una lectura de layout por cambio de tamaño o de fuente, nunca por cuadro */
  const measure = useCallback(() => {
    const layer = layerRef.current;
    if (layer) box.current = { w: layer.clientWidth, h: layer.clientHeight };
    for (const rec of recs.current.values()) {
      if (!rec.text) continue;
      rec.textW = rec.text.offsetWidth;
      rec.textH = rec.text.offsetHeight || 20;
    }
    dirty.current = true;
  }, []);

  /** Qué lado lleva cada texto y cuáles se ocultan por enciman; solo con datos ya medidos */
  const resolveTexts = useCallback(() => {
    const { w } = box.current;
    const { selected: sel, hover, shownMoons: moons } = latest.current;
    const cands: { rec: Rec; rect: Rect; pri: number }[] = [];
    for (const it of itemsRef.current) {
      const rec = recs.current.get(it.id);
      if (!rec?.text) continue;
      if (it.kind === "part" && !moons.has(it.id)) {
        setTextOff(rec, true);
        continue;
      }
      if (rec.off) continue;
      const half = rec.size / 2;
      const tw = rec.textW;
      const th = rec.textH;
      let side: Rec["side"] = "right";
      if (it.center) side = "below";
      else if (rec.x + half + TEXT_GAP + tw > w - EDGE && rec.x - half - TEXT_GAP - tw >= EDGE) side = "left";
      let rect: Rect;
      let shift = 0;
      if (side === "below") {
        const left = rec.x - tw / 2;
        shift = Math.max(EDGE - left, 0) - Math.max(left + tw - (w - EDGE), 0);
        rect = [left + shift, rec.y + half + TEXT_GAP, left + shift + tw, rec.y + half + TEXT_GAP + th];
      } else if (side === "right") {
        const x0 = rec.x + half + TEXT_GAP;
        rect = [x0, rec.y - th / 2, x0 + tw, rec.y + th / 2];
      } else {
        const x1 = rec.x - half - TEXT_GAP;
        rect = [x1 - tw, rec.y - th / 2, x1, rec.y + th / 2];
      }
      if (rec.side !== side) {
        rec.side = side;
        rec.el.dataset.side = side;
      }
      if (rec.shift !== shift) {
        rec.shift = shift;
        rec.text.style.translate = shift ? `${Math.round(shift)}px 0` : "";
      }
      // Núcleo, luego lo seleccionado o con foco, luego lo más brillante
      const pri = (it.center ? 1000 : 0) + (it.id === sel || it.id === hover ? 500 : 0) + it.brightness * 100;
      cands.push({ rec, rect, pri });
    }
    cands.sort((a, b) => b.pri - a.pri);
    const kept: Rect[] = [];
    for (const c of cands) {
      const hidden = kept.some((r) => overlaps(r, c.rect));
      setTextOff(c.rec, hidden);
      if (!hidden) kept.push(c.rect);
    }
  }, []);

  const remeasure = useCallback(() => {
    measure();
    resolveTexts();
  }, [measure, resolveTexts]);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    let alive = true;
    const observer = new ResizeObserver(remeasure);
    observer.observe(layer);
    void document.fonts?.ready.then(() => {
      if (alive) remeasure();
    });
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [remeasure]);

  useEffect(() => {
    remeasure();
  }, [items, remeasure]);

  useEffect(() => {
    itemsRef.current = items;
    latest.current.selected = selected;
    latest.current.shownMoons = shownMoons;
    // Sin cuadros nuevos (movimiento reducido, pinta bajo demanda) los textos se reacomodan con el último conocido
    resolveTexts();
  }, [items, selected, shownMoons, resolveTexts]);

  useImperativeHandle(
    ref,
    () => ({
      update(frame) {
        for (const it of itemsRef.current) {
          const rec = recs.current.get(it.id);
          if (!rec) continue;
          const pt = it.kind === "nebula" ? frame.nebulas.get(it.id) : frame.stars.get(it.id);
          const visible = !!pt && pt.visible;
          if (rec.off === visible) {
            rec.off = !visible;
            if (visible) delete rec.el.dataset.off;
            else rec.el.dataset.off = "";
          }
          if (!pt || !visible) continue;
          const size = sizeFor(pt.radius, it.center);
          if (size !== rec.size) {
            rec.size = size;
            rec.el.style.width = `${size}px`;
            rec.el.style.height = `${size}px`;
          }
          rec.x = pt.x;
          rec.y = pt.y;
          const tx = Math.round(pt.x - size / 2);
          const ty = Math.round(pt.y - size / 2);
          if (tx !== rec.tx || ty !== rec.ty) {
            rec.tx = tx;
            rec.ty = ty;
            rec.el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
          }
        }
        for (const [id, rec] of armRecs.current) {
          const pt = frame.armLabels.get(id as ConstellationId);
          const visible = !!pt && pt.visible;
          if (rec.off === visible) {
            rec.off = !visible;
            if (visible) delete rec.el.dataset.off;
            else rec.el.dataset.off = "";
          }
          if (!pt || !visible) continue;
          // El nombre se queda dentro del lienzo aunque su punto roce el borde
          const tx = Math.round(Math.min(Math.max(pt.x, ARM_EDGE), Math.max(ARM_EDGE, box.current.w - ARM_EDGE)));
          const ty = Math.round(pt.y);
          if (tx !== rec.tx || ty !== rec.ty) {
            rec.tx = tx;
            rec.ty = ty;
            rec.el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
          }
        }
        const now = performance.now();
        if (dirty.current || now - lastResolve.current >= RESOLVE_EVERY_MS) {
          dirty.current = false;
          lastResolve.current = now;
          resolveTexts();
        }
      },
    }),
    [resolveTexts],
  );

  const setHover = (id: string | null) => {
    latest.current.hover = id;
    dirty.current = true;
    resolveTexts();
    onHover(id);
  };

  const fullView = arm === null && selected === null;

  return (
    <div ref={layerRef} className={styles.labels} inert={inert}>
      {items.map((it) => {
        const moonShown = it.kind !== "part" || shownMoons.has(it.id);
        const lit =
          selected === null
            ? arm === null || it.constellation === arm
            : it.id === selected ||
              connected.has(it.id) ||
              (it.kind !== "nebula" && selectedCore !== null && (it.id === selectedCore || it.orbitCore === selectedCore));
        const kindClass = it.kind === "core" ? styles.core : it.kind === "part" ? styles.part : it.kind === "nebula" ? styles.nebula : "";
        return (
          <button
            key={it.id}
            ref={registerLabel}
            type="button"
            data-id={it.id}
            data-off=""
            data-dim={lit ? undefined : ""}
            data-hide={moonShown ? undefined : ""}
            data-selected={selected === it.id ? "" : undefined}
            className={`${styles.label} ${kindClass}`}
            aria-label={it.label}
            aria-expanded={selected === it.id}
            tabIndex={moonShown ? 0 : -1}
            onClick={(e) => onSelect(it.id, e.currentTarget)}
            onMouseEnter={() => setHover(it.id)}
            onMouseLeave={() => setHover(null)}
            onFocus={(e) => {
              setHover(it.id);
              // Un foco de teclado sobre algo fuera de cuadro pide a la escena que lo enmarque
              if (recs.current.get(it.id)?.off && e.currentTarget.matches(":focus-visible")) {
                onReveal(it.id, it.constellation);
              }
            }}
            onBlur={() => {
              setHover(null);
              onRevealEnd();
            }}
          >
            <span className={styles.text} aria-hidden="true">
              {it.text}
            </span>
          </button>
        );
      })}
      {arms.map((a) => (
        <div
          key={a.id}
          ref={registerArm}
          data-id={a.id}
          data-off=""
          data-hide={fullView ? undefined : ""}
          className={styles.armLabel}
          aria-hidden="true"
        >
          <span className={styles.armName}>{a.name}</span>
          <span className={styles.armFacet}>{a.facet}</span>
        </div>
      ))}
    </div>
  );
}
