"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { bookHref, bookLabel } from "@/lib/book/paths";
import { useBook } from "@/lib/reader";
import styles from "./Reader.module.css";

interface ReaderBarProps {
  partNumber: number;
  partTitle: string;
  /** Minutos de lectura de la parte completa */
  totalMinutes: number;
  /** Avance de 0 a 1 (por scroll o por páginas, lo calcula el lector) */
  progress: number;
  /** Hueco para los controles de lectura (modo, tamaño, marcadores) */
  children?: ReactNode;
}

/** Barra fija y mínima: volver al libro, nombre de la parte, progreso y tiempo restante */
export function ReaderBar({ partNumber, partTitle, totalMinutes, progress, children }: ReaderBarProps) {
  const book = useBook();
  const remaining = Math.ceil(totalMinutes * (1 - progress));
  const time = progress >= 0.995 ? "fin" : `${Math.max(1, remaining)} min`;

  return (
    <div className={styles.bar}>
      <div className={styles.barInner}>
        <Link href={bookHref(book.id)} className={styles.barBack} aria-label={`Volver a ${bookLabel(book.id, book.title)}`}>
          <span aria-hidden="true">←</span>
          <span className={styles.barBackText}>{bookLabel(book.id, book.title)}</span>
        </Link>
        <p className={styles.barTitle}>
          Parte {partNumber}
          <span className={styles.barTitleName}> · {partTitle}</span>
          <span className={styles.barTitleTime}> · {time}</span>
        </p>
        <p className={styles.barTime}>{time}</p>
        <div className={styles.barSlot}>{children}</div>
      </div>
      <div
        className={styles.progress}
        role="progressbar"
        aria-label="Avance de lectura"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <span style={{ transform: `scaleX(${progress})` }} />
      </div>
    </div>
  );
}
