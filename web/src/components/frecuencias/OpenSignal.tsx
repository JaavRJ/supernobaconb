"use client";

import { useEffect, useRef, useState } from "react";
import { withBasePath } from "@/lib/base-path";
import { API, type StationState } from "@/lib/frecuencias/contract";
import { useClaimAudio } from "./useClaimAudio";
import styles from "./Radio.module.css";

const GLYPHS = "▒▓░#%&*+=/\\";
const STEPS = 22;
const STEP_MS = 45;

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** La estática se va asentando de izquierda a derecha hasta dejar el texto */
function Scramble({ text, animate }: { text: string; animate: boolean }) {
  const [shown, setShown] = useState(() => (animate && !prefersReducedMotion() ? text.replace(/\S/g, "▒") : text));

  useEffect(() => {
    if (!animate || prefersReducedMotion()) return;
    let step = 0;
    const timer = setInterval(() => {
      step++;
      const settled = Math.floor((text.length * step) / STEPS);
      setShown(
        [...text].map((c, i) => (c === " " || i < settled ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join(""),
      );
      if (step >= STEPS) clearInterval(timer);
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [text, animate]);

  return (
    <>
      <span className={styles.sr}>{text}</span>
      <span aria-hidden="true">{shown}</span>
    </>
  );
}

/** Señal resuelta: título, nota y el audio. Si acaba de abrirse, revela el título y pone el foco en él */
export function OpenSignal({ station, reveal }: { station: StationState; reveal: boolean }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const claim = useClaimAudio();

  useEffect(() => {
    if (reveal) headingRef.current?.focus();
  }, [reveal]);

  return (
    <div className={styles.openSignal} data-reveal={reveal}>
      <h2 ref={headingRef} tabIndex={-1} className={styles.openTitle}>
        <Scramble text={station.title ?? "Señal abierta"} animate={reveal} />
      </h2>
      {station.note && <p className={styles.openNote}>{station.note}</p>}
      <audio
        data-radio
        controls
        preload="none"
        className={styles.audio}
        src={withBasePath(API.audio(station.id))}
        onPlay={(e) => claim(e.currentTarget)}
      />
    </div>
  );
}
