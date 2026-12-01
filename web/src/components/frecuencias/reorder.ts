"use client";

import { useRef, useState, type DragEvent } from "react";

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Arrastre opcional con el ratón o el dedo; el teclado usa siempre los botones */
export function useDragReorder(onMove: (from: number, to: number) => void) {
  const fromRef = useRef<number | null>(null);
  const [over, setOver] = useState<number | null>(null);

  const dragProps = (index: number) => ({
    draggable: true,
    onDragStart: (e: DragEvent) => {
      fromRef.current = index;
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", String(index));
    },
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      setOver(index);
    },
    onDragLeave: () => setOver((o) => (o === index ? null : o)),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      const from = fromRef.current;
      fromRef.current = null;
      setOver(null);
      if (from !== null) onMove(from, index);
    },
    onDragEnd: () => {
      fromRef.current = null;
      setOver(null);
    },
  });

  return { dragProps, over };
}
