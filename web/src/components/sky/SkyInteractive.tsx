"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useId, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from "react";
import { FacetIcon } from "./FacetIcon";
import { coreVisualRadius, type SkyLayout, type SkyNebula, type SkyOrientation } from "./layout";
import { THREAD_LABELS, THREAD_ORDER, type SkySignal, type SkyStarInfo } from "./meta";
import { SignalPanel } from "./SignalPanel";
import { withBasePath } from "@/lib/base-path";
import styles from "./Sky.module.css";
import { useSkyCamera } from "./useSkyCamera";

/** Cielo y nebulosas calculados para una orientación */
export interface SkyVariant {
  layout: SkyLayout;
  nebulas: SkyNebula[];
}

interface SkyInteractiveProps {
  /** El cielo apaisado y el vertical; CSS muestra uno según el ancho */
  variants: Record<SkyOrientation, SkyVariant>;
  starInfo: SkyStarInfo[];
  /** Color de cada constelación, por id */
  constellationColors: Record<string, string>;
  /** Señal activa de cada nebulosa (null si no hay) */
  signals?: Record<string, SkySignal | null>;
  /** Ruta interna a la que lleva la señal de cada nebulosa, si tiene una */
  nebulaLinks?: Record<string, string>;
  /** Cielo de una sola constelación: sin leyenda de hilos */
  compact?: boolean;
}

function classes(...names: (string | false | undefined)[]): string {
  return names.filter(Boolean).join(" ");
}

/** Nombre del área de cada constelación, para las píldoras y los avisos */
const AREA_NAMES: Record<string, string> = {
  supernoba: "Música",
  jabi: "Proceso",
  noba: "Literatura",
};
const areaName = (id: string) => AREA_NAMES[id] ?? id;

type Point = { x: number; y: number };

/** Cierre convexo (cadena monótona de Andrew) de un conjunto de puntos */
function convexHull(points: Point[]): Point[] {
  const pts = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  if (pts.length < 3) return pts;
  const cross = (o: Point, a: Point, b: Point) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const build = (list: Point[]) => {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...build(pts), ...build([...pts].reverse())];
}

/** Forma suave alrededor de las estrellas: cierre convexo de círculos de radio `margin`, con esquinas redondeadas */
function areaPath(stars: Point[], margin: number): string | null {
  if (stars.length === 0) return null;
  const ring: Point[] = [];
  for (const s of stars) {
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      ring.push({ x: s.x + Math.cos(a) * margin, y: s.y + Math.sin(a) * margin });
    }
  }
  const hull = convexHull(ring);
  const mid = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const f = (n: number) => n.toFixed(1);
  const start = mid(hull[hull.length - 1], hull[0]);
  let d = `M${f(start.x)} ${f(start.y)}`;
  for (let i = 0; i < hull.length; i++) {
    const m = mid(hull[i], hull[(i + 1) % hull.length]);
    d += `Q${f(hull[i].x)} ${f(hull[i].y)} ${f(m.x)} ${f(m.y)}`;
  }
  return `${d}Z`;
}

const ORIENTATIONS: SkyOrientation[] = ["landscape", "portrait"];
const NARROW_QUERY = "(max-width: 639px)";

function subscribeNarrow(onChange: () => void) {
  const media = window.matchMedia(NARROW_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/** Orientación del cielo visible; antes de montar (y en el servidor) es apaisada */
function useVisibleOrientation(): SkyOrientation {
  return useSyncExternalStore<SkyOrientation>(
    subscribeNarrow,
    () => (window.matchMedia(NARROW_QUERY).matches ? "portrait" : "landscape"),
    () => "landscape",
  );
}

/** Tipo de puntero del evento de clic, o el último que se vio si el navegador no lo da */
function clickPointerType(event: MouseEvent, fallback: string): string {
  const native = event.nativeEvent as Partial<PointerEvent>;
  return typeof native.pointerType === "string" ? native.pointerType : fallback;
}

export function SkyInteractive({
  variants,
  starInfo,
  constellationColors,
  signals = {},
  nebulaLinks = {},
  compact = false,
}: SkyInteractiveProps) {
  const router = useRouter();
  const visible = useVisibleOrientation();
  // Los ids de useId llevan ":"; se limpian para poder usarlos en url(#…)
  const basePrefix = `sky${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  // Estrella activada con un toque: el siguiente toque en ella navega
  const [touched, setTouched] = useState<string | null>(null);
  const lastPointer = useRef("");
  const anchors = useRef<Record<SkyOrientation, (HTMLAnchorElement | null)[]>>({
    landscape: [],
    portrait: [],
  });
  const [openNebula, setOpenNebula] = useState<string | null>(null);
  const nebulaButtons = useRef(new Map<string, HTMLButtonElement>());
  // El cielo completo se navega; el de una sola constelación se queda quieto
  const { stageRef, sceneHandlers, zoomed, zoomIn, zoomOut, reset, reveal, flyTo, frameTo, isTraveling } = useSkyCamera(!compact);
  // Pausa las animaciones infinitas con el cielo fuera de pantalla o la pestaña oculta
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let onScreen = true;
    const sync = () => {
      if (onScreen && !document.hidden) delete stage.dataset.offscreen;
      else stage.dataset.offscreen = "";
    };
    const observer = new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      sync();
    });
    observer.observe(stage);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      delete stage.dataset.offscreen;
    };
  }, [stageRef]);
  // Temporizador que apaga el trazado de líneas tras la llegada
  const tracingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(tracingTimer.current), []);
  // Constelación a la que se viaja o en la que se está; null es el mapa completo
  const [focus, setFocus] = useState<string | null>(null);
  // Constelación en la que ya se llegó (muestra el título grande)
  const [arrived, setArrived] = useState<string | null>(null);
  // Constelación cuyas líneas se están trazando tras la llegada
  const [tracing, setTracing] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const arrivalRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  // Área resaltada (por ratón o teclado) en el mapa completo
  const [hot, setHot] = useState<string | null>(null);
  /** La última aura encendida conserva el desenfoque mientras se apaga */
  const [lastHot, setLastHot] = useState<string | null>(null);
  const areaRefs = useRef(new Map<string, SVGGElement>());

  const activeId = hovered ?? focused ?? touched;
  const infoById = useMemo(() => new Map(starInfo.map((i) => [i.workId, i])), [starInfo]);
  // Las obras y los hilos son los mismos en las dos orientaciones; solo cambian las posiciones
  const baseLayout = variants.landscape.layout;
  const activeInfo = activeId ? infoById.get(activeId) : undefined;

  const connected = useMemo(() => {
    const ids = new Set<string>();
    if (activeId) {
      for (const t of baseLayout.threads) {
        if (t.from === activeId) ids.add(t.to);
        if (t.to === activeId) ids.add(t.from);
      }
    }
    return ids;
  }, [activeId, baseLayout.threads]);

  useEffect(() => {
    if (!activeId) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setHovered(null);
        setFocused(null);
        setTouched(null);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [activeId]);

  // Al llegar, el foco va al título de la constelación
  useEffect(() => {
    if (arrived) titleRef.current?.focus({ preventScroll: true });
  }, [arrived]);

  /** Centro (fracciones de la escena) y zoom para que la constelación llene la escena visible */
  function targetFor(id: string): { fx: number; fy: number; z: number } | null {
    const { layout } = variants[visible];
    const stars = layout.stars.filter((s) => s.constellation === id);
    if (stars.length === 0) return null;
    const xs = stars.map((s) => s.x);
    const ys = stars.map((s) => s.y);
    const marginX = layout.width * 0.1;
    const marginY = layout.height * 0.12;
    const minX = Math.min(...xs) - marginX;
    const maxX = Math.max(...xs) + marginX;
    const minY = Math.min(...ys) - marginY;
    const maxY = Math.max(...ys) + marginY;
    const z = Math.max(1, Math.min(layout.width / (maxX - minX), layout.height / (maxY - minY)));
    return { fx: (minX + maxX) / 2 / layout.width, fy: (minY + maxY) / 2 / layout.height, z };
  }

  function travelTo(id: string) {
    if (compact || id === focus || isTraveling()) return;
    const target = targetFor(id);
    if (!target) return;
    clearTimeout(tracingTimer.current);
    setTracing(null);
    setFocus(id);
    setArrived(null);
    setTouched(null);
    setHovered(null);
    setFocused(null);
    setHot(null);
    setAnnouncement(`Viajando a ${areaName(id)}`);
    flyTo(target.fx, target.fy, target.z, () => {
      setArrived(id);
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setTracing(id);
        clearTimeout(tracingTimer.current);
        tracingTimer.current = setTimeout(() => setTracing((cur) => (cur === id ? null : cur)), 1800);
      }
      setAnnouncement(`Llegaste a ${areaName(id)}`);
    });
  }

  function goHome() {
    if (!focus || isTraveling()) return;
    const from = focus;
    const active = document.activeElement;
    // Si el foco estaba en el título o en la escena, que no se pierda al desaparecer
    if (active === document.body || arrivalRef.current?.contains(active) || active?.closest("[data-orientation]")) {
      setTimeout(() => areaRefs.current.get(`${visible}:${from}`)?.focus({ preventScroll: true }), 0);
    }
    setFocus(null);
    setArrived(null);
    setTouched(null);
    setHovered(null);
    setFocused(null);
    setHot(null);
    setAnnouncement("Volviendo al mapa completo");
    flyTo(0.5, 0.5, 1, () => setAnnouncement("Mapa completo"));
  }

  // Si el panel de la nebulosa está abierto, Escape solo lo cierra
  const onEscape = useEffectEvent(() => {
    if (openNebula === null) goHome();
  });
  useEffect(() => {
    if (!focus) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onEscape();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [focus]);

  // Con una constelación en foco, un cambio de tamaño u orientación reencuadra sin animar
  const refit = useEffectEvent(() => {
    if (!focus) return;
    const target = targetFor(focus);
    if (target) frameTo(target.fx, target.fy, target.z);
  });
  useEffect(() => {
    refit();
    window.addEventListener("resize", refit);
    return () => window.removeEventListener("resize", refit);
  }, [visible, focus]);

  useEffect(() => {
    if (!touched) return;
    // Tocar fuera de una estrella (o del enlace de la tarjeta) cierra la tarjeta
    const onPointerDown = (event: PointerEvent) => {
      if ((event.target as Element).closest("[data-sky-keep]")) return;
      setTouched(null);
      setHovered(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [touched]);

  function navigate(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    router.push(href);
  }

  /** Con el dedo, el primer toque activa la estrella y el segundo navega */
  function onStarClick(event: MouseEvent<HTMLAnchorElement>, workId: string, href: string) {
    if (clickPointerType(event, lastPointer.current) === "touch" && touched !== workId) {
      event.preventDefault();
      setTouched(workId);
      return;
    }
    navigate(event, href);
  }

  const presentKinds = THREAD_ORDER.filter((k) => baseLayout.threads.some((t) => t.kind === k));

  /** Coloca la tarjeta arriba o abajo según el espacio medido y la mantiene dentro de la escena */
  function placeCard(node: HTMLDivElement | null, starY: number, height: number) {
    const scene = node?.parentElement;
    if (!node || !scene) return;
    const sceneHeight = scene.clientHeight;
    const cardHeight = node.offsetHeight;
    const y = (starY / height) * sceneHeight;
    const below = y + 22;
    const above = y - 22 - cardHeight;
    const fitsBelow = below + cardHeight <= sceneHeight;
    const top = fitsBelow || (above < 0 && below <= sceneHeight - above - cardHeight) ? below : above;
    const max = Math.max(0, sceneHeight - cardHeight);
    node.style.top = `${Math.min(max, Math.max(0, top))}px`;
    // Con zoom la tarjeta se encoge hacia el lado de la estrella para no alejarse de ella
    node.dataset.side = top === below ? "below" : "above";
  }

  /** Un SVG con sus estrellas, la tarjeta y las nebulosas; se llama una vez por orientación */
  function renderScene(orientation: SkyOrientation) {
    const { layout, nebulas } = variants[orientation];
    const { width, height } = layout;
    const portrait = orientation === "portrait";
    const prefix = `${basePrefix}-${orientation}`;
    const starById = new Map(layout.stars.map((s) => [s.workId, s]));
    const active = activeId ? starById.get(activeId) : undefined;
    // Área de toque: hasta la mitad de la distancia al vecino más cercano, sin que se solapen
    const hitBase = portrait ? 30 : 22;
    const hitMax = portrait ? 39 : 30;
    const hitRadius = (star: (typeof layout.stars)[number]) => {
      const nearest = Math.min(
        ...layout.stars.filter((o) => o !== star).map((o) => Math.hypot(o.x - star.x, o.y - star.y)),
      );
      return Math.min(hitMax, Math.max(hitBase, nearest / 2));
    };
    // La tarjeta y el panel solo existen en la escena visible
    const isVisible = orientation === visible;
    // Estando en una constelación, las demás se atenúan (siguen siendo pulsables)
    const outOfFocus = (constellation: string | undefined) => focus !== null && constellation !== focus;
    // En el mapa completo, al resaltar un área las otras se atenúan un poco
    const outOfHot = (constellation: string | undefined) =>
      !compact && focus === null && hot !== null && constellation !== hot;
    // Las estrellas solo se abren en el cielo de una constelación o dentro de la constelación en foco
    const starsLive = (constellation: string) => compact || (focus === constellation && arrived === constellation);
    // Despierta la constelación resaltada en el mapa completo o la que está en foco
    const awakeOf = (constellation: string) =>
      !compact && (focus === null ? hot === constellation : focus === constellation);
    let traceCount = 0;
    const areas = compact
      ? []
      : layout.labels.flatMap((l) => {
          const path = areaPath(
            layout.stars.filter((s) => s.constellation === l.constellation),
            portrait ? 80 : 64,
          );
          return path ? [{ id: l.constellation, path }] : [];
        });

    function cardPlacement(): CSSProperties {
      if (!active) return {};
      const fx = active.x / width;
      // Cerca de un borde la tarjeta se alinea hacia dentro
      const x = fx < 0.35 ? "-14px" : fx > 0.65 ? "calc(-100% + 14px)" : "-50%";
      return { left: `${fx * 100}%`, "--card-x": x } as CSSProperties;
    }

    return (
      <div className={styles.camera}>
        <svg
          className={styles.sky}
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="xMidYMid meet"
          role="group"
          aria-label="Mapa del cielo de Supernoba"
          aria-describedby={`${prefix}-desc`}
        >
          <desc id={`${prefix}-desc`}>
            {compact
              ? "La constelación Supernoba. Cada estrella es un sencillo; las más recientes brillan más."
              : "Tres constelaciones, una por faceta del artista. Cada estrella es una obra; las más recientes brillan más. Los hilos unen obras relacionadas."}
          </desc>

          <defs>
            <filter id={`${prefix}-aura-blur`} x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation={portrait ? 34 : 28} />
            </filter>
            {Object.entries(constellationColors).map(([id, color]) => (
              <radialGradient key={id} id={`${prefix}-halo-${id}`}>
                <stop offset="0%" stopColor={color} stopOpacity="0.9" />
                <stop offset="35%" stopColor={color} stopOpacity="0.35" />
                <stop offset="100%" stopColor={color} stopOpacity="0" />
              </radialGradient>
            ))}
            <radialGradient id={`${prefix}-core-glow`}>
              <stop offset="0%" stopColor="#f2d9a6" stopOpacity="0.38" />
              <stop offset="35%" stopColor="#f2d9a6" stopOpacity="0.12" />
              <stop offset="70%" stopColor="#f2d9a6" stopOpacity="0" />
            </radialGradient>
            {layout.stars
              .filter((s) => s.core && !s.unreleased)
              .map((s) => {
                const size = coreVisualRadius(orientation) * 2;
                return (
                  <mask
                    key={s.workId}
                    id={`${prefix}-core-mask-${s.workId}`}
                    maskUnits="userSpaceOnUse"
                    x={s.x - size / 2}
                    y={s.y - size / 2}
                    width={size}
                    height={size}
                  >
                    <image
                      href={withBasePath("/brand/estrella.jpg")}
                      x={s.x - size / 2}
                      y={s.y - size / 2}
                      width={size}
                      height={size}
                      preserveAspectRatio="xMidYMid meet"
                    />
                  </mask>
                );
              })}
          </defs>

          <g className={styles.auras} aria-hidden="true">
            {areas.map((a) => {
              const on = hot === a.id && focus === null;
              return (
                <path
                  key={a.id}
                  className={classes(styles.aura, on && styles.auraOn)}
                  d={a.path}
                  fill={constellationColors[a.id]}
                  filter={a.id === lastHot ? `url(#${prefix}-aura-blur)` : undefined}
                />
              );
            })}
          </g>

          <g className={styles.areas}>
            {areas.map((a) => {
              const current = focus === a.id;
              const path = (
                <path
                  className={classes(styles.area, current && styles.areaCurrent)}
                  d={a.path}
                />
              );
              if (current) return <g key={a.id}>{path}</g>;
              return (
                <g
                  key={a.id}
                  ref={(node) => {
                    const key = `${orientation}:${a.id}`;
                    if (node) areaRefs.current.set(key, node);
                    else areaRefs.current.delete(key);
                  }}
                  className={styles.areaButton}
                  role="button"
                  tabIndex={isVisible ? 0 : -1}
                  aria-label={`Viajar a ${areaName(a.id)}`}
                  onClick={() => travelTo(a.id)}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" && e.key !== " ") return;
                    e.preventDefault();
                    travelTo(a.id);
                  }}
                  onMouseEnter={() => {
                    setHot(a.id);
                    setLastHot(a.id);
                  }}
                  onMouseLeave={() => setHot((cur) => (cur === a.id ? null : cur))}
                  onFocus={(e) => {
                    if (!e.currentTarget.matches(":focus-visible")) return;
                    setHot(a.id);
                    setLastHot(a.id);
                  }}
                  onBlur={() => setHot((cur) => (cur === a.id ? null : cur))}
                >
                  {path}
                </g>
              );
            })}
          </g>

          <g className={styles.lines}>
            {layout.lines.map((l) => {
              const traceIndex = tracing === l.constellation ? traceCount++ : -1;
              return (
              <line
                key={`${l.from}-${l.to}`}
                pathLength={1}
                style={traceIndex >= 0 ? ({ "--i": traceIndex } as CSSProperties) : undefined}
                className={classes(
                  awakeOf(l.constellation) && styles.awake,
                  traceIndex >= 0 && styles.trace,
                  (activeId !== null ? l.from !== activeId && l.to !== activeId : outOfFocus(l.constellation)) &&
                    styles.dim,
                  outOfHot(l.constellation) && styles.soft,
                )}
                data-constellation={l.constellation}
                x1={l.x1}
                y1={l.y1}
                x2={l.x2}
                y2={l.y2}
              />
              );
            })}
          </g>

          <g className={styles.threads}>
            {layout.threads.map((t) => {
              const isLit = activeId !== null && (t.from === activeId || t.to === activeId);
              const threadDim =
                activeId !== null
                  ? !isLit
                  : outOfFocus(starById.get(t.from)?.constellation) || outOfFocus(starById.get(t.to)?.constellation);
              return (
                <path
                  key={t.id}
                  className={classes(
                    styles.thread,
                    isLit && styles.lit,
                    threadDim && styles.dim,
                    outOfHot(starById.get(t.from)?.constellation) && styles.soft,
                  )}
                  data-kind={t.kind}
                  data-from={t.from}
                  data-to={t.to}
                  d={t.path}
                  fill="none"
                />
              );
            })}
          </g>

          <g className={styles.nebulas} aria-hidden="true">
            {nebulas.map((n, i) => (
              <g key={n.eraId} className={classes(styles.nebulaWrap, focus !== null && styles.dim)}>
                {/* Nube pre-renderizada (nube + degradado radial ya horneados): no hay filtro que recalcular */}
                <image
                  className={styles.nebula}
                  href={withBasePath(`/brand/nebulosa-${(i % 2) + 1}.webp`)}
                  x={n.x - n.r * 2.2}
                  y={n.y - n.r * 1.4}
                  width={n.r * 4.4}
                  height={n.r * 2.8}
                  preserveAspectRatio="none"
                />
              </g>
            ))}
          </g>

          <g className={styles.stars}>
            {layout.stars.map((s, i) => {
              const info = infoById.get(s.workId);
              const twinkle = {
                "--twinkle-delay": `${((i * 0.9) % 4).toFixed(1)}s`,
                "--twinkle-duration": `${(3.2 + (i % 3) * 0.8).toFixed(1)}s`,
              } as CSSProperties;
              const isLit = connected.has(s.workId);
              const dim =
                activeId !== null ? s.workId !== activeId && !isLit : outOfFocus(s.constellation);
              const coreR = coreVisualRadius(orientation);
              const isCoreStar = s.core && !s.unreleased;
              const content = (
                <>
                  <circle
                    className={styles.hit}
                    cx={s.x}
                    cy={s.y}
                    r={isCoreStar ? Math.max(hitRadius(s), coreR * 0.85) : hitRadius(s)}
                  />
                  <circle className={styles.ring} cx={s.x} cy={s.y} r={isCoreStar ? coreR * 0.8 : s.r + 9} />
                  {s.unreleased ? (
                    <circle
                      cx={s.x}
                      cy={s.y}
                      r={s.r + 2}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={1.5}
                      strokeDasharray="3 3"
                      opacity={0.55}
                    />
                  ) : isCoreStar ? (
                    <>
                      <circle cx={s.x} cy={s.y} r={coreR * 2.7} fill={`url(#${prefix}-core-glow)`} />
                      <g className={styles.core}>
                        <rect
                          x={s.x - coreR}
                          y={s.y - coreR}
                          width={coreR * 2}
                          height={coreR * 2}
                          fill="#fff"
                          mask={`url(#${prefix}-core-mask-${s.workId})`}
                        />
                      </g>
                    </>
                  ) : (
                    <>
                      <circle
                        cx={s.x}
                        cy={s.y}
                        className={styles.halo}
                        r={s.r * (3 + 4 * s.brightness)}
                        fill={`url(#${prefix}-halo-${s.constellation})`}
                        opacity={s.brightness}
                      />
                      <g className={styles.core}>
                        <circle
                          cx={s.x}
                          cy={s.y}
                          r={s.r * (0.6 + 0.4 * s.brightness)}
                          fill={s.color}
                          opacity={0.55 + 0.45 * s.brightness}
                        />
                      </g>
                    </>
                  )}
                </>
              );
              return (
                <g
                  key={s.workId}
                  className={classes(
                    s.unreleased ? styles.unreleased : styles.star,
                    dim && styles.dim,
                    outOfHot(s.constellation) && styles.soft,
                    awakeOf(s.constellation) && styles.awake,
                    !starsLive(s.constellation) && styles.inert,
                  )}
                  data-work-id={s.workId}
                  data-constellation={s.constellation}
                  style={twinkle}
                >
                  {info && starsLive(s.constellation) ? (
                    <a
                      ref={(node) => {
                        anchors.current[orientation][i] = node;
                      }}
                      href={withBasePath(info.href)}
                      tabIndex={0}
                      draggable={false}
                      className={styles.link}
                      aria-label={info.ariaLabel}
                      data-sky-keep=""
                      onPointerDown={(e) => {
                        lastPointer.current = e.pointerType;
                      }}
                      onClick={(e) => onStarClick(e, s.workId, info.href)}
                      onMouseEnter={() => setHovered(s.workId)}
                      onMouseLeave={() => setHovered(null)}
                      onFocus={(e) => {
                        // Un clic de ratón no debe dejar la tarjeta fija
                        if (e.currentTarget.matches(":focus-visible")) {
                          setFocused(s.workId);
                          reveal(s.x / width, s.y / height);
                        }
                      }}
                      onBlur={() => setFocused((cur) => (cur === s.workId ? null : cur))}
                      onKeyDown={(e) => {
                        lastPointer.current = "";
                        const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
                        if (!step || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
                        const total = layout.stars.length;
                        // Salta las estrellas sin enlace hasta la siguiente válida
                        for (let n = 1; n < total; n++) {
                          const next = anchors.current[orientation][(i + step * n + total * n) % total];
                          if (next) {
                            e.preventDefault();
                            next.focus();
                            return;
                          }
                        }
                      }}
                    >
                      {content}
                    </a>
                  ) : (
                    content
                  )}
                </g>
              );
            })}
          </g>

          <g aria-hidden="true">
            {layout.stars
              .filter((s) => s.main)
              .map((s) => {
                const coreR = coreVisualRadius(orientation);
                const side = s.x < width / 2 ? -1 : 1;
                const radius = portrait ? 26 : 19;
                const x = s.core ? s.x + coreR * 1.15 : s.x + side * (s.r + radius + 14);
                const y = s.core ? s.y + coreR * 0.8 : s.y - (s.r + radius + 8);
                const dim =
                  activeId !== null
                    ? s.workId !== activeId && !connected.has(s.workId)
                    : outOfFocus(s.constellation);
                return (
                  <FacetIcon
                    key={s.workId}
                    constellation={s.constellation}
                    x={x}
                    y={y}
                    radius={radius}
                    dim={dim}
                  />
                );
              })}
          </g>

          <g className={styles.labels}>
            {layout.labels.map((l) => (
              <text
                key={l.constellation}
                x={l.x}
                y={l.y}
                textAnchor="middle"
                className={classes(
                  hot === l.constellation && styles.labelLit,
                  (outOfFocus(l.constellation) || outOfHot(l.constellation)) && styles.dim,
                  focus !== null && styles.labelGone,
                )}
              >
                <tspan className={portrait ? styles.namePortrait : styles.name}>{l.name}</tspan>
                <tspan
                  className={portrait ? styles.facetPortrait : styles.facet}
                  x={l.x}
                  dy={portrait ? 30 : 22}
                >
                  {l.facet}
                </tspan>
              </text>
            ))}
          </g>
        </svg>

        {isVisible && active && activeInfo && (
          <div
            ref={(node) => placeCard(node, active.y, height)}
            className={styles.card}
            style={cardPlacement()}
            aria-hidden="true"
          >
            <div className={styles.cardCover} style={{ "--c": active.color } as CSSProperties}>
              {activeInfo.coverUrl ? (
                <Image
                  src={withBasePath(activeInfo.coverUrl)}
                  alt=""
                  width={128}
                  height={128}
                  sizes="64px"
                  className={styles.cardImage}
                />
              ) : (
                <span>{activeInfo.title}</span>
              )}
            </div>
            <div className={styles.cardText}>
              <p className={styles.cardTitle}>{activeInfo.title}</p>
              <p className={styles.cardMeta}>
                {activeInfo.typeLabel} · {activeInfo.dateLabel}
              </p>
              {activeInfo.eraName && <p className={styles.cardEra}>{activeInfo.eraName}</p>}
              {touched === active.workId && (
                // El acceso accesible es el enlace de la propia estrella; este es solo para el dedo
                <a
                  href={withBasePath(activeInfo.href)}
                  tabIndex={-1}
                  className={styles.cardLink}
                  data-sky-keep=""
                  onClick={(e) => navigate(e, activeInfo.href)}
                >
                  Ver obra
                </a>
              )}
            </div>
          </div>
        )}

        {nebulas.map((n) => {
          const isOpen = openNebula === n.eraId;
          const left = `${(n.x / width) * 100}%`;
          const buttonKey = `${orientation}:${n.eraId}`;
          return (
            <div key={n.eraId}>
              <button
                type="button"
                id={`${prefix}-nebula-btn-${n.eraId}`}
                ref={(node) => {
                  if (node) nebulaButtons.current.set(buttonKey, node);
                  else nebulaButtons.current.delete(buttonKey);
                }}
                className={styles.nebulaButton}
                style={{
                  left,
                  top: `${(n.y / height) * 100}%`,
                  width: `${((n.r * 3) / width) * 100}%`,
                }}
                aria-label="Una nebulosa. Ver señal"
                aria-expanded={isOpen}
                aria-controls={isOpen ? `${prefix}-signal-${n.eraId}` : undefined}
                onClick={() => setOpenNebula(isOpen ? null : n.eraId)}
              />
              {isOpen && isVisible && (
                <SignalPanel
                  id={`${prefix}-signal-${n.eraId}`}
                  signal={signals[n.eraId] ?? null}
                  href={nebulaLinks[n.eraId]}
                  style={
                    {
                      left: `clamp(calc(var(--signal-w) / 2), ${left}, calc(100% - var(--signal-w) / 2))`,
                      top: `${((n.y + n.r) / height) * 100}%`,
                      "--top": `${((n.y + n.r) / height) * 100}%`,
                    } as CSSProperties
                  }
                  triggerId={`${prefix}-nebula-btn-${n.eraId}`}
                  onClose={(returnFocus) => {
                    setOpenNebula(null);
                    if (returnFocus) nebulaButtons.current.get(buttonKey)?.focus();
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
    );
  }

  const arrivedLabel = arrived ? baseLayout.labels.find((l) => l.constellation === arrived) : undefined;

  return (
    <div className={styles.wrapper}>
      {!compact && (
        <p className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
        </p>
      )}
      <div
        ref={stageRef}
        className={classes(styles.stage, !compact && styles.navigable)}
        data-zoomed={zoomed || undefined}
      >
        {!compact && (
          <>
            <div className={classes(styles.dust, styles.dustFar)} aria-hidden="true" />
            <div className={classes(styles.dust, styles.dustNear)} aria-hidden="true" />
          </>
        )}
        {!compact && arrivedLabel && (
          <div ref={arrivalRef} className={styles.arrival}>
            <h2 ref={titleRef} tabIndex={-1} className={styles.arrivalTitle}>
              {arrivedLabel.name}
            </h2>
            <p className={styles.arrivalFacet}>{arrivedLabel.facet}</p>
            <button type="button" className={classes(styles.control, styles.arrivalBack)} onClick={goHome}>
              ← mapa completo
            </button>
          </div>
        )}
        {ORIENTATIONS.map((orientation) => (
          <div
            key={orientation}
            className={classes(
              styles.scene,
              orientation === "portrait" ? styles.scenePortrait : styles.sceneLandscape,
            )}
            data-orientation={orientation}
            {...sceneHandlers}
          >
            {renderScene(orientation)}
          </div>
        ))}
        {!compact && (
          <div className={styles.controls}>
            <span className={styles.hint} aria-hidden="true">
              arrastra para navegar
            </span>
            <button type="button" className={styles.control} onClick={zoomOut} aria-label="Alejar el cielo">
              −
            </button>
            <button type="button" className={styles.control} onClick={zoomIn} aria-label="Acercar el cielo">
              +
            </button>
            <button
              type="button"
              className={classes(styles.control, styles.controlWide)}
              onClick={() => {
                if (isTraveling()) return;
                if (focus) goHome();
                else reset();
              }}
              aria-label="Volver a ver todo el cielo"
            >
              centrar
            </button>
          </div>
        )}
      </div>

      {!compact && presentKinds.length > 0 && (
        <ul className={styles.legend} aria-label="Tipos de hilo">
          {presentKinds.map((kind) => (
            <li key={kind}>
              <svg className={styles.legendSample} viewBox="0 0 40 8" aria-hidden="true">
                <line
                  className={styles.thread}
                  data-kind={kind}
                  x1={2}
                  y1={4}
                  x2={38}
                  y2={4}
                />
              </svg>
              {THREAD_LABELS[kind]}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
