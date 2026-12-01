"use client";

import { useEffect, useState } from "react";
import { DIAL } from "@/lib/frecuencias/contract";
import { useAttempt } from "./useAttempt";
import { useClaimAudio } from "./useClaimAudio";
import { useNoise } from "./useNoise";
import type { ChallengeProps } from "./types";
import shared from "./Challenge.module.css";
import styles from "./DialChallenge.module.css";

/** Solo para el respaldo escrito; la respuesta la valida siempre el servidor */
const TARGET_MILLI = 40637;
const CLOSE_MILLI = 20;
const FAILS_FOR_ASSIST = 4;

const MILLI = 1000;
const START_MILLI = 34000;
/** Pasos en milésimas, calculados con enteros para evitar errores de redondeo */
const COARSE_STEP = Math.round(DIAL.coarse * MILLI);
const FINE_STEP = Math.round(DIAL.fine * MILLI);
const FINE_MAX = Math.round(DIAL.fineRange * MILLI);
const COARSE_MIN = Math.round(DIAL.min * MILLI);
const COARSE_MAX = Math.round(DIAL.max * MILLI);

/** Mismo almacenamiento que cuenta los fallos en useAttempt */
function readFails(): number {
  try {
    return Number(window.sessionStorage.getItem("frecuencias:fallos:senal-1")) || 0;
  } catch {
    return 0;
  }
}

function signed(milli: number): string {
  const sign = milli < 0 ? "-" : "+";
  return `${sign}${(Math.abs(milli) / MILLI).toFixed(3)}`;
}

export function DialChallenge({ id, onSolved, onTune }: ChallengeProps & { onTune: (freq: number | null) => void }) {
  const [coarse, setCoarse] = useState(START_MILLI);
  const [fine, setFine] = useState(0);
  const [sentMilli, setSentMilli] = useState<number | null>(null);
  const [fails, setFails] = useState(readFails);
  const [assist, setAssist] = useState(false);
  const { active, start, stop, setFrequency } = useNoise();
  const claim = useClaimAudio();
  const { submit, busy, error, last, hint } = useAttempt(id, onSolved);

  const milli = coarse + fine;
  const freq = milli / MILLI;

  useEffect(() => {
    onTune(freq);
  }, [freq, onTune]);

  useEffect(() => () => onTune(null), [onTune]);

  useEffect(() => {
    setFrequency(freq);
  }, [freq, setFrequency]);

  const toggleSound = () => {
    if (active) {
      stop();
    } else {
      claim();
      start().catch(stop);
    }
  };

  const nudge = (delta: number) => setFine((f) => Math.min(Math.max(f + delta, -FINE_MAX), FINE_MAX));

  const fix = async () => {
    setSentMilli(milli);
    await submit({ challenge: "dial", answer: { frequency: freq } });
    setFails(readFails());
  };

  const failed = last && !last.ok && !busy && sentMilli !== null;
  let written = "";
  if (failed) {
    written = "Esa no es la señal.";
  }
  let direction = "";
  if (failed && assist) {
    const diff = TARGET_MILLI - sentMilli;
    direction = diff > 0 ? "Más arriba." : "Más abajo.";
    if (Math.abs(diff) < CLOSE_MILLI) direction += " Muy cerca.";
  }

  return (
    <div className={shared.wrap}>
      <p className={shared.prompt}>
        {active
          ? "Una emisora transmite desde algún punto del dial. Gira las perillas hasta que se aquiete."
          : "Enciende el radio y sintoniza de oído. Los audífonos ayudan."}
      </p>
      <div className={styles.panel}>
        <p className={shared.readout}>
          <span aria-hidden="true">{freq.toFixed(3)}</span>
          <span className={shared.unit}>MHz</span>
        </p>

        <div className={styles.knob}>
          <label className={styles.label} htmlFor="dial-gruesa">
            Sintonía gruesa
          </label>
          <input
            id="dial-gruesa"
            className={`${styles.range} ${styles.coarse}`}
            type="range"
            min={COARSE_MIN}
            max={COARSE_MAX}
            step={COARSE_STEP}
            value={coarse}
            onChange={(e) => setCoarse(Number(e.target.value))}
            aria-valuetext={`${(coarse / MILLI).toFixed(1)} megahercios`}
          />
          <div className={styles.scale} aria-hidden="true">
            <span>{DIAL.min}</span>
            <span>{(DIAL.min + DIAL.max) / 2}</span>
            <span>{DIAL.max}</span>
          </div>
        </div>

        <div className={styles.knob}>
          <label className={styles.label} htmlFor="dial-fina">
            Sintonía fina
          </label>
          <div className={styles.fineRow}>
            <button
              type="button"
              className={`${shared.btn} ${shared.mini}`}
              onClick={() => nudge(-FINE_STEP)}
              disabled={fine <= -FINE_MAX}
              aria-label="Bajar una milésima"
            >
              −
            </button>
            <input
              id="dial-fina"
              className={`${styles.range} ${styles.fine}`}
              type="range"
              min={-FINE_MAX}
              max={FINE_MAX}
              step={FINE_STEP}
              value={fine}
              onChange={(e) => setFine(Number(e.target.value))}
              aria-valuetext={`${signed(fine)} megahercios`}
            />
            <button
              type="button"
              className={`${shared.btn} ${shared.mini}`}
              onClick={() => nudge(FINE_STEP)}
              disabled={fine >= FINE_MAX}
              aria-label="Subir una milésima"
            >
              +
            </button>
          </div>
          <p className={styles.fineValue} aria-hidden="true">
            {signed(fine)}
          </p>
        </div>
      </div>

      <div className={shared.actions}>
        <button type="button" className={shared.btn} aria-pressed={active} onClick={toggleSound}>
          {active ? "Apagar radio" : "Encender radio"}
        </button>
        <button
          type="button"
          className={`${shared.btn} ${shared.primary}`}
          disabled={busy || (!active && !assist)}
          onClick={() => void fix()}
        >
          Fijar señal
        </button>
        {fails >= FAILS_FOR_ASSIST && !assist && (
          <button type="button" className={shared.btn} onClick={() => setAssist(true)}>
            No puedo oírlo
          </button>
        )}
      </div>
      <p className={shared.msg} role="status">
        {written} {direction}
      </p>
      {error && (
        <p className={shared.error} role="alert">
          {error}
        </p>
      )}
      {hint && <p className={shared.hint}>{hint}</p>}
    </div>
  );
}
