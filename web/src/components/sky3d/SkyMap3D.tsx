"use client";

import { useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import type { CreateSkyScene } from "./contract";
import type { SkyMapData } from "./layout3d";
import { pause } from "./pause";
import styles from "./SkyMap3D.module.css";

interface SkyMap3DProps {
  data: SkyMapData;
  /** El mapa 2D renderizado por el servidor: es lo que ve quien no tenga JS o WebGL */
  children: ReactNode;
}

type ViewProps = {
  data: SkyMapData;
  createScene: CreateSkyScene;
  onReady: () => void;
  onFail: () => void;
};

interface Loaded {
  View: ComponentType<ViewProps>;
  createScene: CreateSkyScene;
}

/** Con cuánta anticipación (px) se empieza a descargar el 3D antes de que el mapa entre en pantalla */
const PRELOAD_MARGIN = "400px";

/** El navegador conoce WebGL2. No se crea un contexto de prueba (cuesta): si al montar no se puede, la vista cede al 2D */
function knowsWebGL2(): boolean {
  return typeof WebGL2RenderingContext !== "undefined";
}

/** Espera a que la página termine de cargar y el navegador tenga un rato libre */
async function whenIdle(): Promise<void> {
  if (document.readyState !== "complete") {
    await new Promise<void>((resolve) => window.addEventListener("load", () => resolve(), { once: true }));
  }
  if (typeof requestIdleCallback === "undefined") return pause(200);
  await new Promise<void>((resolve) => requestIdleCallback(() => resolve(), { timeout: 2000 }));
}

function saveDataOn(): boolean {
  return Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
}

/**
 * Mapa de la portada: el 2D del servidor siempre está; el 3D se descarga al acercarse a la pantalla,
 * se monta encima (invisible) y, al pintar su primer cuadro, lo reemplaza. Si algo falla se queda el 2D.
 */
export function SkyMap3D({ data, children }: SkyMap3DProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const flatRef = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [ready, setReady] = useState(false);
  const [swapped, setSwapped] = useState(false);
  // Un solo intento: tras un fallo no se reintenta
  const [failed, setFailed] = useState(false);

  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => {
    setFailed(true);
    setReady(false);
    setSwapped(false);
  }, []);

  // Carga: solo con WebGL2, sin ahorro de datos y cuando el mapa está por entrar en pantalla
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || saveDataOn()) return;
    let cancelled = false;
    let observer: IntersectionObserver | null = null;

    // Cada paso va en su propia tarea para no trabar la página mientras arranca
    const load = async () => {
      if (!knowsWebGL2()) return;
      try {
        await whenIdle();
        if (cancelled) return;
        const view = await import("./SkyMapView");
        await pause();
        // Primero el núcleo de three (lo único que usa `helpers`) y luego el renderizador: dos tareas en vez de una
        await import("./scene/helpers");
        await pause();
        const scene = await import("./scene");
        await pause();
        if (!cancelled) setLoaded({ View: view.SkyMapView, createScene: scene.createSkyScene });
      } catch {
        if (!cancelled) setFailed(true);
      }
    };

    if (typeof IntersectionObserver === "undefined") {
      void load();
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          observer?.disconnect();
          void load();
        },
        { rootMargin: PRELOAD_MARGIN },
      );
      observer.observe(frame);
    }
    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, []);

  // El cruce espera a que nadie esté usando el 2D (puntero presionado o foco dentro)
  useEffect(() => {
    if (!ready || swapped || failed) return;
    const flat = flatRef.current;
    if (!flat) return;
    let pointerDown = false;
    const busy = () => pointerDown || flat.contains(document.activeElement);
    const attempt = () => {
      if (!busy()) setSwapped(true);
    };
    const down = () => {
      pointerDown = true;
    };
    const up = () => {
      pointerDown = false;
      // Deja que el foco del clic termine de asentarse
      setTimeout(attempt, 0);
    };
    flat.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    flat.addEventListener("focusout", attempt);
    attempt();
    return () => {
      flat.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      flat.removeEventListener("focusout", attempt);
    };
  }, [ready, swapped, failed]);

  const View = loaded && !failed ? loaded.View : null;

  return (
    <div ref={frameRef} className={styles.frame} data-swapped={swapped ? "" : undefined}>
      {/* El 2D conserva su lugar en el flujo: el hueco no cambia de tamaño al cruzar */}
      <div ref={flatRef} className={styles.flat} inert={swapped} aria-hidden={swapped ? true : undefined}>
        {children}
      </div>
      {View && loaded && (
        <div className={styles.layer3d} inert={!swapped} aria-hidden={swapped ? undefined : true}>
          <View data={data} createScene={loaded.createScene} onReady={onReady} onFail={onFail} />
        </div>
      )}
    </div>
  );
}
