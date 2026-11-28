"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { IconClose } from "./readerIcons";
import styles from "./Reader.module.css";

interface ReaderSheetProps {
  id: string;
  title: string;
  /** Botón de la barra que lo abre: no cuenta como "fuera" y recibe el foco al cerrar */
  triggerRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  wide?: boolean;
  children: ReactNode;
}

/**
 * Panel de la barra: tarjeta bajo la barra en escritorio, hoja inferior con fondo oscurecido
 * en celular. Escape y clic fuera lo cierran y el foco vuelve al botón que lo abrió.
 */
export function ReaderSheet({ id, title, triggerRef, onClose, wide, children }: ReaderSheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const panel = panelRef.current;
    const trigger = triggerRef.current;
    panel?.focus({ preventScroll: true });
    const giveBack = () => {
      if (panel?.contains(document.activeElement)) trigger?.focus({ preventScroll: true });
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      giveBack();
      closeRef.current();
    };
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element;
      if (panel?.contains(target) || trigger?.contains(target)) return;
      // El fondo oscuro cierra con su propio clic, para que el toque no llegue al texto de abajo
      if (target.closest("[data-sheet-backdrop]")) return;
      giveBack();
      closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [triggerRef]);

  const close = () => {
    triggerRef.current?.focus({ preventScroll: true });
    onClose();
  };

  return (
    <>
      <div className={styles.sheetBackdrop} data-sheet-backdrop aria-hidden="true" onClick={close} />
      <div
        ref={panelRef}
        id={id}
        role="dialog"
        aria-label={title}
        tabIndex={-1}
        className={`${styles.sheet} ${wide ? styles.sheetWide : ""}`}
      >
        <span className={styles.sheetGrip} aria-hidden="true" />
        <div className={styles.sheetHead}>
          <h2 className={styles.sheetTitle}>{title}</h2>
          <button type="button" className={styles.sheetClose} aria-label={`Cerrar ${title.toLocaleLowerCase("es")}`} onClick={close}>
            <IconClose size={16} />
          </button>
        </div>
        <div className={styles.sheetBody}>{children}</div>
      </div>
    </>
  );
}
