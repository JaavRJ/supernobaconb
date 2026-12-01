"use client";

import Link from "next/link";
import { useState } from "react";
import { CAPSULE_HOURS } from "@/lib/frecuencias/contract";
import { moveItem, useDragReorder } from "./reorder";
import { useAttempt } from "./useAttempt";
import type { ChallengeProps } from "./types";
import styles from "./Challenge.module.css";

export function CapsulasChallenge({ id, onSolved }: ChallengeProps) {
  const [order, setOrder] = useState<string[]>([...CAPSULE_HOURS]);
  const [moved, setMoved] = useState("");
  const { submit, busy, error, last, hint } = useAttempt(id, onSolved);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length || from === to) return;
    setOrder(moveItem(order, from, to));
    setMoved(`${order[from]} pasa al capítulo ${to + 1}.`);
  };
  const { dragProps, over } = useDragReorder(move);

  return (
    <div className={styles.wrap}>
      <p className={styles.prompt}>
        Cuatro cápsulas perdidas, cada una con su hora. Ordénalas del capítulo 1 al 4.
      </p>
      <ol className={styles.list}>
        {order.map((hour, i) => (
          <li key={hour} className={styles.item} data-over={over === i} {...dragProps(i)}>
            <span className={styles.pos} aria-hidden="true">
              {i + 1}
            </span>
            <span className={styles.itemText}>
              <span className={styles.sr}>Capítulo {i + 1}: </span>
              {hour}
            </span>
            <button
              type="button"
              className={`${styles.btn} ${styles.mini}`}
              aria-label={`Subir ${hour}`}
              disabled={i === 0}
              onClick={() => move(i, i - 1)}
            >
              ↑
            </button>
            <button
              type="button"
              className={`${styles.btn} ${styles.mini}`}
              aria-label={`Bajar ${hour}`}
              disabled={i === order.length - 1}
              onClick={() => move(i, i + 1)}
            >
              ↓
            </button>
          </li>
        ))}
      </ol>
      <p className={styles.sr} role="status">
        {moved}
      </p>
      <div className={styles.actions}>
        <button
          type="button"
          className={`${styles.btn} ${styles.primary}`}
          disabled={busy}
          onClick={() => void submit({ challenge: "capsulas", answer: { order } })}
        >
          Fijar orden
        </button>
        <Link href="/superlibro2" className={styles.link}>
          Leer el libro
        </Link>
      </div>
      <p className={styles.msg} role="status">
        {last && !last.ok ? `${last.correct ?? 0} de ${CAPSULE_HOURS.length} en su lugar.` : ""}
      </p>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {hint && <p className={styles.hint}>{hint}</p>}
    </div>
  );
}
