"use client";

import { useEffect, useEffectEvent, useRef, type ReactNode } from "react";
import type { SceneInsets } from "./contract";
import styles from "./SkyMapView.module.css";

interface SheetProps {
  /** Hoja inferior (celular) en vez de lateral derecha */
  narrow: boolean;
  /** Id del título que la nombra */
  labelledBy: string;
  onInsets: (insets: SceneInsets) => void;
  children: ReactNode;
}

/**
 * Contenedor de la ficha y del panel de señal. Informa a la escena cuánto espacio del lienzo tapa
 * (medido, no supuesto) para que la cámara centre en lo que queda libre.
 */
export function Sheet({ narrow, labelledBy, onInsets, children }: SheetProps) {
  const ref = useRef<HTMLElement>(null);
  const report = useEffectEvent(onInsets);

  useEffect(() => {
    const el = ref.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;
    const measure = () => {
      const box = el.getBoundingClientRect();
      const area = parent.getBoundingClientRect();
      report(
        narrow
          ? { right: 0, bottom: Math.max(0, Math.round(area.bottom - box.top)) }
          : { right: Math.max(0, Math.round(area.right - box.left)), bottom: 0 },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    observer.observe(parent);
    return () => {
      observer.disconnect();
      report({ right: 0, bottom: 0 });
    };
  }, [narrow]);

  return (
    <section ref={ref} className={styles.sheet} aria-labelledby={labelledBy} data-no-drag="">
      {children}
    </section>
  );
}
