"use client";

import Link from "next/link";
import { useState } from "react";
import { TRIVIA } from "@/lib/frecuencias/contract";
import { useAttempt } from "./useAttempt";
import type { ChallengeProps } from "./types";
import styles from "./Challenge.module.css";

export function TriviaChallenge({ id, onSolved }: ChallengeProps) {
  const [choices, setChoices] = useState<(number | null)[]>(() => TRIVIA.map(() => null));
  const { submit, busy, error, last, hint } = useAttempt(id, onSolved);
  const complete = choices.every((c) => c !== null);

  return (
    <form
      className={styles.wrap}
      onSubmit={(e) => {
        e.preventDefault();
        if (!complete) return;
        void submit({ challenge: "trivia", answer: { choices: choices as number[] } });
      }}
    >
      <p className={styles.prompt}>Seis preguntas. Esta señal solo se abre con todas bien.</p>
      {TRIVIA.map((q, qi) => (
        <fieldset key={q.question} className={styles.question}>
          <legend>{q.question}</legend>
          {q.options.map((option, oi) => (
            <label key={option} className={styles.radio}>
              <input
                type="radio"
                name={`pregunta-${qi}`}
                checked={choices[qi] === oi}
                onChange={() => setChoices((prev) => prev.map((c, i) => (i === qi ? oi : c)))}
              />
              <span>{option}</span>
            </label>
          ))}
        </fieldset>
      ))}
      <div className={styles.actions}>
        <button type="submit" className={`${styles.btn} ${styles.primary}`} disabled={!complete || busy}>
          Fijar señal
        </button>
        <Link href="/musica" className={styles.link}>
          Escuchar las canciones
        </Link>
        <Link href="/libros/bduem" className={styles.link}>
          Abrir el libro
        </Link>
      </div>
      <p className={styles.msg} role="status">
        {last && !last.ok ? "Hay interferencia: algo no cuadra." : ""}
      </p>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {hint && <p className={styles.hint}>{hint}</p>}
    </form>
  );
}
