"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { withBasePath } from "@/lib/base-path";
import { API, CASSETTE_PIECES, type WavePiece } from "@/lib/frecuencias/contract";
import { moveItem } from "./reorder";
import { useAttempt } from "./useAttempt";
import { useStripDrag } from "./useStripDrag";
import type { ChallengeProps } from "./types";
import challenge from "./Challenge.module.css";
import styles from "./CaseteChallenge.module.css";

/** Orden inicial fijo: revuelto, pero igual para todos */
const START_ORDER = ["f", "b", "h", "d", "a", "g", "c", "e"];

type Phase = "loading" | "ready" | "failed";

/** Cada muestra es un vértice: x avanza con el tiempo y la altura es la amplitud (−1..1) */
function toPoints(samples: number[]): string {
  const last = Math.max(1, samples.length - 1);
  return samples.map((v, i) => `${((i / last) * 100).toFixed(3)},${(4 + ((1 - v) / 2) * 92).toFixed(3)}`).join(" ");
}

/** Dos decimales con el signo menos tipográfico para que el lector de pantalla lo diga como tal */
function fmt(v: number): string {
  return v.toFixed(2).replace("-", "−");
}

function Reel() {
  return (
    <svg className={styles.reel} viewBox="0 0 60 60" aria-hidden="true">
      <circle cx="30" cy="30" r="26" fill="#1b1710" stroke="#5a4a30" strokeWidth="2" />
      <circle cx="30" cy="30" r="9" fill="#0d0b08" stroke="#9a8f78" strokeWidth="2" />
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <line key={deg} x1="30" y1="30" x2="30" y2="21" stroke="#9a8f78" strokeWidth="2" transform={`rotate(${deg} 30 30)`} />
      ))}
      <circle cx="30" cy="30" r="3" fill="#e0a458" />
    </svg>
  );
}

function Wave({ points }: { points: string }) {
  return (
    <svg className={styles.wave} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <line className={styles.axis} x1="0" y1="50" x2="100" y2="50" vectorEffect="non-scaling-stroke" />
      <polyline className={styles.trace} points={points} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function CaseteChallenge({ id, onSolved }: ChallengeProps) {
  const [order, setOrder] = useState<string[]>(START_ORDER);
  const [samples, setSamples] = useState<Record<string, number[]>>({});
  const [phase, setPhase] = useState<Phase>("loading");
  const [failMsg, setFailMsg] = useState("");
  const [round, setRound] = useState(0);
  const [moved, setMoved] = useState("");
  const gripRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const focusPiece = useRef<string | null>(null);
  const { submit, busy, error, last, hint } = useAttempt(id, onSolved);

  /** Los 8 tramos se piden juntos; cada reintento arranca una ronda nueva */
  useEffect(() => {
    const ctrl = new AbortController();
    Promise.all(
      CASSETTE_PIECES.map(async (piece) => {
        const res = await fetch(withBasePath(API.piece(piece)), { signal: ctrl.signal, credentials: "same-origin" });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as WavePiece;
        if (!Array.isArray(data.points) || data.points.length < 2) throw new Error("forma");
        return [piece, data.points] as const;
      }),
    )
      .then((entries) => {
        if (ctrl.signal.aborted) return;
        setSamples(Object.fromEntries(entries));
        setPhase("ready");
      })
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return;
        const status = err instanceof Error ? err.message : "";
        setFailMsg(
          status === "403"
            ? "Esta señal todavía no está abierta."
            : status === "503"
              ? "La estación está fuera del aire."
              : "No se pudo cargar la cinta.",
        );
        setPhase("failed");
      });
    return () => ctrl.abort();
  }, [round]);

  const retry = () => {
    setPhase("loading");
    setRound((r) => r + 1);
  };

  const polylines = useMemo(
    () => Object.fromEntries(Object.entries(samples).map(([piece, s]) => [piece, toPoints(s)])),
    [samples],
  );

  const move = useCallback((from: number, to: number) => {
    if (from === to) return;
    setOrder((cur) => moveItem(cur, from, to));
    setMoved(`Tramo movido al lugar ${to + 1} de ${CASSETTE_PIECES.length}.`);
  }, []);

  const { drag, itemProps, offsetStyle } = useStripDrag(order.length, move);

  /** Al mover con el teclado el foco se queda en el mismo tramo, aunque React cambie su posición */
  useEffect(() => {
    const piece = focusPiece.current;
    if (piece) {
      gripRefs.current[piece]?.focus();
      focusPiece.current = null;
    }
  }, [order]);

  const onGripKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const to = e.key === "ArrowLeft" ? i - 1 : e.key === "ArrowRight" ? i + 1 : -1;
    if (to < 0 || to >= order.length) {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") e.preventDefault();
      return;
    }
    e.preventDefault();
    focusPiece.current = order[i];
    move(i, to);
  };

  const ready = phase === "ready";

  return (
    <div className={challenge.wrap}>
      <p className={challenge.prompt}>La cinta de la última señal se rompió en ocho tramos. Únelos: la onda nunca se corta.</p>
      {phase === "loading" && (
        <p className={challenge.msg} role="status">
          Cargando la cinta…
        </p>
      )}
      {phase === "failed" && (
        <>
          <p className={challenge.error} role="alert">
            {failMsg}
          </p>
          <div className={challenge.actions}>
            <button type="button" className={`${challenge.btn} ${challenge.primary}`} onClick={retry}>
              Reintentar
            </button>
          </div>
        </>
      )}
      {ready && (
        <>
          <div className={styles.tape} data-dragging={drag !== null}>
            <Reel />
            <ol className={styles.strip}>
              {order.map((piece, i) => {
                const s = samples[piece];
                return (
                  <li
                    key={piece}
                    className={styles.row}
                    data-lifted={drag?.from === i}
                    style={offsetStyle(i)}
                    {...itemProps(i)}
                  >
                    <button
                      type="button"
                      ref={(el) => {
                        gripRefs.current[piece] = el;
                      }}
                      data-grip
                      aria-describedby="casete-ayuda"
                      className={styles.grip}
                      aria-label={`Tramo, lugar ${i + 1} de ${order.length}: empieza en ${fmt(s[0])}, termina en ${fmt(s[s.length - 1])}`}
                      onKeyDown={(e) => onGripKey(e, i)}
                    >
                      <Wave points={polylines[piece]} />
                    </button>
                  </li>
                );
              })}
            </ol>
            <Reel />
          </div>
          <p id="casete-ayuda" className={styles.sr}>
            Flechas izquierda y derecha para mover el tramo.
          </p>
          <p className={styles.sr} role="status" aria-live="polite">
            {moved}
          </p>
          <div className={challenge.actions}>
            <button
              type="button"
              className={`${challenge.btn} ${challenge.primary}`}
              disabled={busy}
              onClick={() => void submit({ challenge: "casete", answer: { order } })}
            >
              Fijar cinta
            </button>
          </div>
        </>
      )}
      <p className={challenge.msg} role="status">
        {last && !last.ok ? "La onda todavía se rompe en algún punto." : ""}
      </p>
      {error && (
        <p className={challenge.error} role="alert">
          {error}
        </p>
      )}
      {hint && <p className={challenge.hint}>{hint}</p>}
    </div>
  );
}
