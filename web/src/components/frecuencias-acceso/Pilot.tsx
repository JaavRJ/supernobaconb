"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import styles from "./Pilot.module.css";

const LABELS = ["40.6", "señal débil · 1/3", "casi · 2/3"] as const;
const IDLE_MS = 6000;

/** Un suspiro de estática, ~150 ms y muy bajo; solo se llama dentro de un clic */
function sigh() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const length = Math.floor(ctx.sampleRate * 0.15);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const fade = 1 - i / length;
      data[i] = (Math.random() * 2 - 1) * fade;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 2400;
    const gain = ctx.createGain();
    gain.gain.value = 0.03;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.onended = () => void ctx.close();
    source.start();
  } catch {
    // Sin audio disponible, el piloto sigue funcionando en silencio
  }
}

/** Piloto de radio del pie: tres clics seguidos llevan a /frecuencias */
export function Pilot() {
  const router = useRouter();
  const pathname = usePathname();
  const onRadio = pathname === "/frecuencias";
  const [level, setLevel] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const onClick = useCallback(() => {
    if (onRadio) return;
    sigh();
    if (timer.current) clearTimeout(timer.current);
    if (level >= 2) {
      setLevel(0);
      router.push("/frecuencias");
      return;
    }
    setLevel(level + 1);
    timer.current = setTimeout(() => setLevel(0), IDLE_MS);
  }, [level, onRadio, router]);

  const lit = onRadio ? 3 : level;
  const label = onRadio ? LABELS[0] : LABELS[level];
  const description = onRadio
    ? "Piloto del radio: sintonizado en 40.6"
    : level === 0
      ? "Piloto del radio: apagado. Tres clics llevan a las frecuencias"
      : `Piloto del radio: señal ${level} de 3`;

  return (
    <>
      <button type="button" className={styles.pilot} data-level={lit} onClick={onClick} aria-label={description}>
        <span className={styles.dot} aria-hidden="true" />
        <span className={styles.label} aria-hidden="true">
          {label}
        </span>
      </button>
      <span role="status" className={styles.srOnly}>
        {level > 0 && !onRadio ? description : ""}
      </span>
    </>
  );
}
