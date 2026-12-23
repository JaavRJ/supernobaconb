import { ColorManagement, LinearSRGBColorSpace, Scene, Vector3, WebGLRenderer } from "three";
import type { BufferGeometry, Material, Object3D, Texture } from "three";
import type { ConstellationId } from "@/types/content";
import type { CreateSkyScene, SceneFrame, SceneHandle, ScreenPoint, SceneView } from "../contract";
import { createAstrolabe } from "./astrolabe";
import { createBodies, type Body, type LookState } from "./bodies";
import { CameraRig, armPose, bodyPose, homePose, isNarrow, type Pose } from "./camera";
import { createGalaxy } from "./galaxy";
import { pause as nextTask } from "../pause";
import { attachInput } from "./input";
import { createDottedRingTexture, createGlowTexture } from "./textures";

const MAX_DPR = 1.75;
/** Los nombres y estrellas pegados al borde aún cuentan como visibles hasta este margen (px CSS) */
const EDGE_MARGIN = 48;
/** Giro automático de reposo (rad/s): apenas se nota */
const DRIFT_SPEED = 0.025;
const CONTEXT_ATTRIBUTES: WebGLContextAttributes = {
  alpha: true,
  depth: true,
  stencil: false,
  antialias: true,
  premultipliedAlpha: true,
  preserveDrawingBuffer: false,
};
/** Tope de espera a que el navegador compile los shaders en segundo plano (ms) */
const COMPILE_TIMEOUT = 3000;

/** Libera geometrías, materiales y texturas de todo lo que cuelga de `root` */
function disposeTree(root: Object3D): void {
  root.traverse((object) => {
    const item = object as Object3D & { geometry?: BufferGeometry; material?: Material | Material[]; isSprite?: boolean };
    // Los sprites comparten una sola geometría interna: se deja en paz
    if (item.geometry && !item.isSprite) item.geometry.dispose();
    const materials = Array.isArray(item.material) ? item.material : item.material ? [item.material] : [];
    for (const material of materials) {
      (material as Material & { map?: Texture | null }).map?.dispose();
      material.dispose();
    }
  });
}

/** Escenas vivas y el valor de `ColorManagement` que había antes de la primera */
let liveScenes = 0;
let previousColorManagement = true;

export const createSkyScene: CreateSkyScene = async (canvas, data, options) => {
  // Cada paso caro va en su propia tarea para no trabar la página
  await nextTask();
  if (options.signal.aborted) return null;
  // Lanza si no hay WebGL; aún no se ha creado nada más. Los atributos son los que three pediría
  const context = canvas.getContext("webgl2", CONTEXT_ATTRIBUTES);
  if (!context) throw new Error("WebGL2 no disponible");
  await nextTask();
  if (options.signal.aborted) return null;
  const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  // Los colores se escriben tal cual, sin conversión: así el resplandor sale en el #f2d9a6 exacto
  if (liveScenes === 0) previousColorManagement = ColorManagement.enabled;
  liveScenes++;
  ColorManagement.enabled = false;
  const cleanups: (() => void)[] = [];
  let disposed = false;

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    for (const cleanup of cleanups.reverse()) cleanup();
    // Sin forceContextLoss: el mismo lienzo puede volver a usarse (React StrictMode)
    renderer.dispose();
    liveScenes--;
    if (liveScenes === 0) ColorManagement.enabled = previousColorManagement;
  };

  try {
    renderer.outputColorSpace = LinearSRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    // Revisar errores obliga a esperar la compilación de cada shader: solo en desarrollo
    renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";

    const scene = new Scene();
    const rig = new CameraRig();
    const glow = createGlowTexture();
    const dotted = createDottedRingTexture();
    cleanups.push(() => {
      disposeTree(scene);
      glow.dispose();
      dotted.dispose();
    });

    const previousTouchAction = canvas.style.touchAction;
    canvas.style.touchAction = "pan-y";
    cleanups.push(() => {
      canvas.style.touchAction = previousTouchAction;
    });

    await nextTask();
    // Cada parte se cuelga en cuanto existe: así `dispose` la libera aunque se aborte a medias
    const galaxy = await createGalaxy(data, isNarrow(canvas.clientWidth), glow);
    scene.add(galaxy);
    await nextTask();
    const astrolabe = createAstrolabe(data.radius);
    const bodies = createBodies(data, glow, dotted);
    scene.add(astrolabe.group, bodies.group);
    await nextTask();
    if (options.signal.aborted) {
      dispose();
      return null;
    }
    let cssW = canvas.clientWidth;
    let cssH = canvas.clientHeight;

    // Lo más lejano que debe caber al encuadrar todo: el disco y los nombres de brazo
    const labelPoints = new Map<ConstellationId, ScreenPoint>(
      data.arms.map((a) => [a.id, { x: 0, y: 0, visible: false, radius: 0 }]),
    );
    // Arreglos para recorrer en cada cuadro sin crear iteradores
    const labelList = data.arms.map((a) => ({
      world: new Vector3(...a.labelPosition),
      point: labelPoints.get(a.id) as ScreenPoint,
    }));
    const bodyList: Body[] = [...bodies.stars.values(), ...bodies.nebulas.values()];
    const reach = data.arms.reduce((m, a) => Math.max(m, Math.hypot(a.labelPosition[0], a.labelPosition[2])), data.radius);
    const armById = new Map(data.arms.map((a) => [a.id, a]));

    const frame: SceneFrame = {
      stars: new Map([...bodies.stars].map(([id, body]) => [id, body.point])),
      nebulas: new Map([...bodies.nebulas].map(([id, body]) => [id, body.point])),
      armLabels: labelPoints,
    };

    let reduced = options.reducedMotion;
    let view: SceneView = { arm: null, selected: null };
    let hover: string | null = null;
    let insets = { right: 0, bottom: 0 };
    /** Alguien movió la cámara a mano: apaga el giro automático */
    let interacted = false;
    /** La cámara ya no está donde la dejó la última vista pedida */
    let moved = false;
    let selectedMoon = false;
    let sized = false;
    let ready = false;
    let lost = false;
    // Con observador, nada se anima hasta que confirme que el lienzo se ve
    let onScreen = typeof IntersectionObserver === "undefined";
    /** Shaders compilados y datos ya en la tarjeta gráfica: se puede pintar sin trabar */
    let warm = false;
    let dirty = true;
    let time = 0;
    let last = 0;
    let rafId = 0;

    const look: LookState = { selected: null, hover: null, arm: null };
    const applyLook = () => {
      look.selected = view.selected;
      look.hover = hover;
      look.arm = view.arm;
      bodies.applyLook(look);
    };

    const selectedBody = (): Body | undefined =>
      view.selected ? (bodies.stars.get(view.selected) ?? bodies.nebulas.get(view.selected)) : undefined;

    /** Dónde debe estar la cámara para lo que se mira ahora */
    const poseForView = (): Pose => {
      const th = rig.destination.th;
      if (cssW <= 0 || cssH <= 0) return { ...rig.destination };
      const body = selectedBody();
      if (body) {
        const kind = body.moon ? "moon" : bodies.nebulas.has(body.id) ? "nebula" : "star";
        return bodyPose(body.position, kind, cssW, cssH, th);
      }
      const arm = view.arm ? armById.get(view.arm) : undefined;
      if (arm) return armPose(arm.focus, arm.focusRadius, cssW, cssH, th);
      return homePose(reach, cssW, cssH);
    };

    // Reutilizados en cada cuadro
    const tmp = new Vector3();
    const project = (world: Vector3, size: number, out: ScreenPoint) => {
      const { camera } = rig;
      tmp.copy(world).applyMatrix4(camera.matrixWorldInverse);
      const depth = -tmp.z;
      if (depth < 0.1) {
        out.visible = false;
        return;
      }
      tmp.applyMatrix4(camera.projectionMatrix);
      out.x = ((tmp.x + 1) / 2) * cssW;
      out.y = ((1 - tmp.y) / 2) * cssH;
      out.radius = size > 0 ? Math.max(5, (size * rig.pixelsPerUnit(cssH)) / depth) : 0;
      out.visible = out.x > -EDGE_MARGIN && out.x < cssW + EDGE_MARGIN && out.y > -EDGE_MARGIN && out.y < cssH + EDGE_MARGIN;
    };

    /** Pinta un cuadro y avisa a la interfaz; false si el lienzo aún no tiene tamaño */
    const paint = (): boolean => {
      if (cssW <= 0 || cssH <= 0) return false;
      rig.place(cssW, cssH);
      bodies.placeMoons(time);
      renderer.render(scene, rig.camera);
      for (let i = 0; i < bodyList.length; i++) project(bodyList[i].position, bodyList[i].size, bodyList[i].point);
      for (let i = 0; i < labelList.length; i++) project(labelList[i].world, 0, labelList[i].point);
      options.onFrame(frame);
      if (!ready && !disposed) {
        ready = true;
        options.onReady();
      }
      return true;
    };

    const canRun = () => warm && !disposed && !lost && onScreen && !document.hidden;

    /** Algo falló al pintar: se detiene y la interfaz vuelve al 2D (una sola vez) */
    const fail = () => {
      if (lost || disposed) return;
      lost = true;
      pause();
      options.onLost();
    };

    const tick = (now: number) => {
      rafId = 0;
      // Sin tamaño no hay nada que pintar; el ResizeObserver lo despierta
      if (!canRun() || cssW <= 0 || cssH <= 0) return;
      try {
        frameStep(now);
      } catch {
        fail();
      }
    };

    const frameStep = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      let changed = dirty;
      dirty = false;
      if (rig.step(now)) changed = true;
      if (rig.stepInsets(dt)) changed = true;
      if (!reduced) {
        // Una luna elegida se queda quieta para poder mirarla; las demás órbitas siguen
        if (!selectedMoon) time += dt;
        astrolabe.spin(dt);
        const resting = !interacted && !view.selected && !view.arm && !rig.isFlying;
        if (resting) rig.drift(dt * DRIFT_SPEED);
        changed = true;
      }
      if (changed && !paint()) dirty = true;
      // Con movimiento reducido solo se vuelve a pintar cuando algo cambia
      if (!reduced) schedule();
    };

    function schedule() {
      if (rafId || !canRun()) return;
      rafId = requestAnimationFrame(tick);
    }
    const requestRender = () => {
      dirty = true;
      schedule();
    };
    const pause = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      last = 0;
    };
    cleanups.push(pause);

    const onVisibility = () => (document.hidden ? pause() : requestRender());
    document.addEventListener("visibilitychange", onVisibility);
    cleanups.push(() => document.removeEventListener("visibilitychange", onVisibility));

    if (typeof IntersectionObserver !== "undefined") {
      const observer = new IntersectionObserver((entries) => {
        onScreen = entries[entries.length - 1].isIntersecting;
        if (onScreen) requestRender();
        else pause();
      });
      observer.observe(canvas);
      cleanups.push(() => observer.disconnect());
    }

    const onContextLost = (event: Event) => {
      event.preventDefault();
      fail();
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    cleanups.push(() => canvas.removeEventListener("webglcontextlost", onContextLost));

    const applySize = (width: number, height: number) => {
      cssW = width;
      cssH = height;
      if (width <= 0 || height <= 0) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));
      renderer.setSize(width, height, false);
      rig.setLimits(Math.max(60, homePose(reach, width, height).r * 1.25), reach);
      // Mientras nadie haya movido la cámara, el encuadre sigue al tamaño (girar el celular, por ejemplo)
      if (!sized || !moved) {
        const pose = poseForView();
        // Al encuadrar todo se conserva el giro actual para que no salte
        if (sized && !view.arm && !view.selected) pose.th = rig.pose.th;
        rig.flyTo(pose, performance.now(), true);
      }
      sized = true;
      requestRender();
    };
    const resizeObserver = new ResizeObserver((entries) => {
      const box = entries[entries.length - 1].contentRect;
      applySize(box.width, box.height);
    });
    resizeObserver.observe(canvas);
    cleanups.push(() => resizeObserver.disconnect());

    cleanups.push(
      attachInput(canvas, {
        onStart: () => {
          interacted = true;
          moved = true;
          rig.interrupt();
        },
        onDrag: (dx, dy, touch) => {
          rig.rotate(-dx * 0.006, touch ? 0 : -dy * 0.005);
          requestRender();
        },
        onZoom: (factor) => {
          rig.dolly(factor);
          requestRender();
        },
      }),
    );

    cleanups.push(
      bodies.loadImages(() => {
        applyLook();
        requestRender();
      }),
    );

    applyLook();
    applySize(cssW, cssH);

    /**
     * Prepara la escena por partes, cada una en su tarea: compila los shaders sin esperarlos, los espera en
     * segundo plano y pinta cada grupo por separado (el lienzo aún no se ve) para subir sus datos poco a poco.
     */
    const warmUp = async () => {
      const parts = [...galaxy.children, astrolabe.group, bodies.group];
      const stopped = () => disposed || lost;
      rig.place(Math.max(1, cssW), Math.max(1, cssH));
      for (const part of parts) {
        await nextTask();
        if (stopped()) return;
        renderer.compile(part, rig.camera, scene);
      }
      const programs = (renderer.info.programs ?? []) as unknown as { isReady: () => boolean }[];
      const limit = performance.now() + COMPILE_TIMEOUT;
      while (performance.now() < limit) {
        await nextTask(16);
        if (stopped()) return;
        if (programs.every((p) => p.isReady())) break;
      }
      for (const part of parts) {
        for (const other of parts) other.visible = other === part;
        renderer.render(scene, rig.camera);
        for (const other of parts) other.visible = true;
        await nextTask();
        if (stopped()) return;
      }
      warm = true;
      // El primer cuadro completo se pinta aunque el mapa todavía no esté en pantalla
      if (paint()) dirty = false;
      schedule();
    };
    warmUp().catch(fail);

    const handle: SceneHandle = {
      setView: (next) => {
        const exists = next.selected !== null && (bodies.stars.has(next.selected) || bodies.nebulas.has(next.selected));
        const selected = exists ? next.selected : null;
        const overview = next.arm === null && selected === null;
        const same = next.arm === view.arm && selected === view.selected;
        // La misma vista no reinicia el vuelo ni pisa el giro; "Todo el mapa" sí recentra si se movió
        if (same && !moved) return;
        view = { arm: next.arm, selected };
        selectedMoon = selectedBody()?.moon !== undefined;
        moved = false;
        if (overview) interacted = false;
        applyLook();
        if (cssW > 0 && cssH > 0) rig.flyTo(poseForView(), performance.now(), reduced);
        requestRender();
      },
      setInsets: (next) => {
        insets = next;
        rig.setInsets(next, reduced);
        requestRender();
      },
      setHover: (id) => {
        hover = id;
        applyLook();
        requestRender();
      },
      zoomBy: (factor) => {
        interacted = true;
        moved = true;
        const to = { ...rig.destination };
        to.r /= factor;
        rig.flyTo(to, performance.now(), reduced);
        requestRender();
      },
      rotateBy: (horizontal, vertical) => {
        interacted = true;
        moved = true;
        rig.rotate(horizontal, vertical);
        requestRender();
      },
      setReducedMotion: (next) => {
        reduced = next;
        if (next) {
          rig.finish();
          rig.setInsets(insets, true);
        }
        requestRender();
      },
      dispose,
    };
    return handle;
  } catch (error) {
    dispose();
    throw error;
  }
};
