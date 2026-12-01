"use client";

import { useState, type KeyboardEvent } from "react";
import type { Heat } from "@/lib/frecuencias/contract";
import { useAttempt } from "./useAttempt";
import type { ChallengeProps } from "./types";
import styles from "./Challenge.module.css";

const YEARS = { min: 2020, max: 2026 };
const HEAT_TEXT: Record<Heat, string> = {
  frio: "frío",
  tibio: "tibio",
  caliente: "caliente",
  exacto: "exacto",
};

interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  display: string;
  heat?: Heat;
  onChange: (value: number) => void;
}

/** Perilla de pasos: botones − y +, y flechas del teclado sobre el valor */
function Stepper({ label, value, min, max, display, heat, onChange }: StepperProps) {
  const set = (v: number) => onChange(Math.min(Math.max(v, min), max));
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === "ArrowUp" || e.key === "ArrowRight" ? 1 : e.key === "ArrowDown" || e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    set(value + step);
  };
  return (
    <div className={styles.group} role="group" aria-label={label}>
      <span className={styles.groupLabel} aria-hidden="true">
        {label}
      </span>
      <button type="button" className={`${styles.btn} ${styles.mini}`} aria-label={`${label} más`} onClick={() => set(value + 1)}>
        +
      </button>
      <div
        className={styles.stepper}
        role="spinbutton"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={display}
        data-heat={heat}
        onKeyDown={onKey}
      >
        {display}
      </div>
      <button type="button" className={`${styles.btn} ${styles.mini}`} aria-label={`${label} menos`} onClick={() => set(value - 1)}>
        −
      </button>
      <span className={styles.heat} data-heat={heat} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className={styles.heatText}>{heat ? HEAT_TEXT[heat] : ""}</span>
    </div>
  );
}

export function FechaChallenge({ id, onSolved }: ChallengeProps) {
  const [day, setDay] = useState(15);
  const [month, setMonth] = useState(6);
  const [year, setYear] = useState(2023);
  const { submit, busy, error, last, hint } = useAttempt(id, onSolved);
  const heat = last && !last.ok ? last.heat : undefined;

  return (
    <div className={styles.wrap}>
      <p className={styles.prompt}>Un archivo sin nombre. Solo quedó el día en que nació.</p>
      <div className={styles.steppers}>
        <Stepper label="Día" value={day} min={1} max={31} display={String(day).padStart(2, "0")} heat={heat?.day} onChange={setDay} />
        <Stepper label="Mes" value={month} min={1} max={12} display={String(month).padStart(2, "0")} heat={heat?.month} onChange={setMonth} />
        <Stepper label="Año" value={year} min={YEARS.min} max={YEARS.max} display={String(year)} heat={heat?.year} onChange={setYear} />
      </div>
      <div className={styles.actions}>
        <button
          type="button"
          className={`${styles.btn} ${styles.primary}`}
          disabled={busy}
          onClick={() => void submit({ challenge: "fecha", answer: { day, month, year } })}
        >
          Fijar fecha
        </button>
      </div>
      <p className={styles.msg} role="status">
        {heat ? `Día: ${HEAT_TEXT[heat.day]}. Mes: ${HEAT_TEXT[heat.month]}. Año: ${HEAT_TEXT[heat.year]}.` : ""}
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
