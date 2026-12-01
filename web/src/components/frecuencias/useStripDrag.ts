"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";

interface DragState {
  from: number;
  to: number;
  dx: number;
  width: number;
}

interface Session {
  from: number;
  pointerId: number;
  startX: number;
  lastX: number;
  width: number;
  count: number;
  target: HTMLElement;
}

/**
 * Arrastre horizontal de tramos del mismo ancho con pointer events, con ratón o dedo desde cualquier parte.
 * Los tramos llevan touch-action: pan-y, así un gesto vertical sigue desplazando la página.
 */
export function useStripDrag(count: number, onMove: (from: number, to: number) => void) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const session = useRef<Session | null>(null);
  const current = useRef<DragState | null>(null);
  const onMoveRef = useRef(onMove);

  useEffect(() => {
    onMoveRef.current = onMove;
  }, [onMove]);

  const update = useCallback(() => {
    const s = session.current;
    if (!s) return;
    const raw = s.lastX - s.startX;
    const dx = Math.min(Math.max(raw, -s.from * s.width), (s.count - 1 - s.from) * s.width);
    const to = Math.min(Math.max(Math.round(s.from + dx / s.width), 0), s.count - 1);
    current.current = { from: s.from, to, dx, width: s.width };
    setDrag(current.current);
  }, []);

  const finish = useCallback((commit: boolean) => {
    const s = session.current;
    if (!s) return;
    session.current = null;
    if (s.target.hasPointerCapture(s.pointerId)) s.target.releasePointerCapture(s.pointerId);
    const d = current.current;
    current.current = null;
    setDrag(null);
    if (commit && d && d.to !== d.from) onMoveRef.current(d.from, d.to);
  }, []);

  /** Escape cancela el arrastre */
  const dragging = drag !== null;
  useEffect(() => {
    if (!dragging) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [dragging, finish]);

  const itemProps = (i: number) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (session.current || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      session.current = {
        from: i,
        pointerId: e.pointerId,
        startX: e.clientX,
        lastX: e.clientX,
        width: e.currentTarget.getBoundingClientRect().width,
        count,
        target: e.currentTarget,
      };
      current.current = { from: i, to: i, dx: 0, width: session.current.width };
      setDrag(current.current);
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      const s = session.current;
      if (!s || e.pointerId !== s.pointerId) return;
      s.lastX = e.clientX;
      update();
    },
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
      if (session.current?.pointerId === e.pointerId) finish(true);
    },
    // Si el tramo pierde la captura no queda un arrastre colgado. Con el dedo también burbujea aquí la captura
    // implícita del botón al pasar al tramo: esa no cuenta.
    onLostPointerCapture: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.target === session.current?.target) finish(false);
    },
    onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => {
      if (session.current?.pointerId === e.pointerId) finish(false);
    },
  });

  /** Desplazamiento visual del tramo i mientras dura el arrastre */
  const offsetStyle = (i: number): CSSProperties | undefined => {
    if (!drag) return undefined;
    const { width } = drag;
    if (i === drag.from) return { transform: `translateX(${drag.dx}px)` };
    if (drag.from < drag.to && i > drag.from && i <= drag.to) return { transform: `translateX(${-width}px)` };
    if (drag.from > drag.to && i >= drag.to && i < drag.from) return { transform: `translateX(${width}px)` };
    return undefined;
  };

  return { drag, itemProps, offsetStyle };
}
