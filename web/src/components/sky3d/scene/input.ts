export interface InputHandlers {
  /** Se confirmó un arrastre o pellizco: corta vuelos y apaga el giro automático */
  onStart: () => void;
  /** Arrastre en píxeles CSS; con dedo solo importa el horizontal */
  onDrag: (dx: number, dy: number, touch: boolean) => void;
  /** Mayor que 1 acerca */
  onZoom: (factor: number) => void;
}

/** Cuánto debe moverse el puntero (px) para que cuente como arrastre y no como clic o toque */
const DRAG_THRESHOLD = 6;
/** Tiempo máximo que espera el clic que sigue a un arrastre antes de dejar de anularlo (ms) */
const CLICK_WINDOW = 400;

interface Pointer {
  /** Última posición ya aplicada; hasta confirmar el arrastre es la de inicio */
  x: number;
  y: number;
  startX: number;
  startY: number;
  touch: boolean;
  dragging: boolean;
}

/**
 * Arrastre con puntero, pellizco de dos dedos y Ctrl + rueda, sobre la raíz de la interfaz (así también
 * se arrastra desde las etiquetas). Lo que nazca dentro de `[data-no-drag]` se ignora. No se captura el
 * puntero hasta confirmar el arrastre: un clic o toque sin moverse llega intacto a su botón, y tras un
 * arrastre real se anula el clic que sigue. La rueda sola es de la página.
 */
export function attachInput(canvas: HTMLCanvasElement, handlers: InputHandlers): () => void {
  const root: HTMLElement = canvas.parentElement ?? canvas;
  const pointers = new Map<number, Pointer>();
  let pinch = 0;
  let clickTimer: ReturnType<typeof setTimeout> | undefined;

  const ignored = (e: Event) => e.target instanceof Element && e.target.closest("[data-no-drag]") !== null;

  const spread = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  const capture = (id: number) => {
    try {
      root.setPointerCapture(id);
    } catch {
      // El puntero ya no existe: no hay nada que capturar
    }
  };

  const swallowClick = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    stopSwallowing();
  };
  function stopSwallowing() {
    root.removeEventListener("click", swallowClick, true);
    clearTimeout(clickTimer);
  }
  /** Anula solo el próximo clic; si no llega, se retira solo */
  const armClickGuard = () => {
    stopSwallowing();
    root.addEventListener("click", swallowClick, true);
    clickTimer = setTimeout(stopSwallowing, CLICK_WINDOW);
  };

  const confirm = (p: Pointer, id: number) => {
    if (p.dragging) return;
    p.dragging = true;
    capture(id);
    handlers.onStart();
  };

  const down = (e: PointerEvent) => {
    // Un toque nuevo es intención nueva: el clic que se iba a anular era el del arrastre anterior
    stopSwallowing();
    if (ignored(e) || (e.pointerType === "mouse" && e.button !== 0)) return;
    pointers.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      touch: e.pointerType !== "mouse",
      dragging: false,
    });
    if (pointers.size === 2) {
      // Segundo dedo: es un pellizco
      for (const [id, p] of pointers) confirm(p, id);
      pinch = spread();
    }
  };

  const move = (e: PointerEvent) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    if (pointers.size >= 2) {
      p.x = e.clientX;
      p.y = e.clientY;
      if (pointers.size === 2) {
        const now = spread();
        if (pinch > 0 && now > 0) handlers.onZoom(now / pinch);
        pinch = now;
      }
      return;
    }
    if (!p.dragging) {
      const tx = e.clientX - p.startX;
      const ty = e.clientY - p.startY;
      if (Math.hypot(tx, ty) < DRAG_THRESHOLD) return;
      // Con dedo, el movimiento vertical es de la página
      if (p.touch && Math.abs(tx) <= Math.abs(ty)) return;
      confirm(p, e.pointerId);
    }
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    handlers.onDrag(dx, dy, p.touch);
  };

  const up = (e: PointerEvent) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId);
    pinch = 0;
    if (p.dragging) {
      if (root.hasPointerCapture?.(e.pointerId)) root.releasePointerCapture(e.pointerId);
      if (e.type === "pointerup") armClickGuard();
    }
  };

  const wheel = (e: WheelEvent) => {
    // Sin Ctrl la rueda es de la página
    if (!e.ctrlKey || ignored(e)) return;
    e.preventDefault();
    handlers.onStart();
    handlers.onZoom(1 / Math.max(0.2, 1 + e.deltaY * 0.002));
  };

  root.addEventListener("pointerdown", down);
  root.addEventListener("pointermove", move);
  root.addEventListener("pointerup", up);
  root.addEventListener("pointercancel", up);
  root.addEventListener("wheel", wheel, { passive: false });
  return () => {
    root.removeEventListener("pointerdown", down);
    root.removeEventListener("pointermove", move);
    root.removeEventListener("pointerup", up);
    root.removeEventListener("pointercancel", up);
    root.removeEventListener("wheel", wheel);
    stopSwallowing();
    pointers.clear();
  };
}
