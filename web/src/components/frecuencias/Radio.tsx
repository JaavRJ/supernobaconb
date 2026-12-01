"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  STATION_IDS,
  type RadioState,
  type StationId,
  type StationState,
  type StationStatus,
} from "@/lib/frecuencias/contract";
import { loadState } from "./api";
import { CapsulasChallenge } from "./CapsulasChallenge";
import { CaseteChallenge } from "./CaseteChallenge";
import { DialChallenge } from "./DialChallenge";
import { FechaChallenge } from "./FechaChallenge";
import { OpenSignal } from "./OpenSignal";
import { TriviaChallenge } from "./TriviaChallenge";
import styles from "./Radio.module.css";

type Phase = "loading" | "ready" | "error" | "down";

const STATUS_TEXT: Record<StationStatus, string> = {
  abierta: "abierta",
  disponible: "señal débil",
  bloqueada: "sin recepción",
};

/** Dónde descansa la aguja con cada señal elegida (solo decorativo) */
const NEEDLE_REST: Record<StationId, number> = {
  "senal-1": 33.4,
  "senal-2": 37.2,
  "senal-3": 42.6,
  "senal-4": 45.3,
  "senal-5": 48.1,
};

const SCALE_MARKS = [30, 35, 40, 45, 50];
const KNOB_STEP_DEG = 36;

const isStationId = (v: string | null): v is StationId => STATION_IDS.some((id) => id === v);

export function Radio() {
  const initial = useSearchParams().get("senal");
  const [phase, setPhase] = useState<Phase>("loading");
  const [state, setState] = useState<RadioState | null>(null);
  const [selected, setSelected] = useState<StationId | null>(isStationId(initial) ? initial : null);
  const [justOpened, setJustOpened] = useState<StationId | null>(null);
  const [tuned, setTuned] = useState<number | null>(null);
  const [load, setLoad] = useState(0);
  const screenRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    loadState(ctrl.signal).then((res) => {
      if (ctrl.signal.aborted) return;
      if (res.kind === "ok") {
        setState(res.data);
        setPhase("ready");
      } else {
        setPhase(res.kind === "down" ? "down" : "error");
      }
    });
    return () => ctrl.abort();
  }, [load]);

  const retry = () => {
    setPhase("loading");
    setLoad((n) => n + 1);
  };

  const solved = (id: StationId, next: RadioState) => {
    setState(next);
    setJustOpened(id);
  };

  const choose = (id: StationId) => {
    setSelected(id);
    setTuned(null);
    setJustOpened(null);
    // En celular la pantalla queda bajo la lista: se trae a la vista con el contenido ya pintado
    requestAnimationFrame(() => {
      const screen = screenRef.current;
      if (!screen || screen.getBoundingClientRect().top < window.innerHeight * 0.6) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      screen.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    });
  };

  const stations: StationState[] = state?.stations ?? [];
  const current = stations.find((s) => s.id === selected) ?? null;
  const allOpen = stations.length > 0 && stations.every((s) => s.status === "abierta");
  const needle = tuned ?? (selected ? NEEDLE_REST[selected] : 30);
  const knobIndex = selected ? STATION_IDS.indexOf(selected) : -1;

  const nextStation = () => {
    const next = STATION_IDS[(knobIndex + 1) % STATION_IDS.length];
    choose(next);
  };

  return (
    <div className={styles.radio}>
      <header className={styles.head}>
        <h1 className={styles.name}>NOBA 40.6 FM</h1>
        <p className={styles.tagline}>la radio brillante</p>
      </header>

      <div className={styles.scale} aria-hidden="true">
        <div className={styles.track}>
          <div className={styles.ticks} />
          {SCALE_MARKS.map((m) => (
            <span key={m} className={styles.mark} style={{ left: `${((m - 30) / 20) * 100}%` }}>
              {m}
            </span>
          ))}
          <div className={styles.needle} style={{ left: `${((needle - 30) / 20) * 100}%` }} />
        </div>
      </div>

      <div className={styles.controls}>
        <button type="button" className={styles.knob} onClick={nextStation} aria-label="Perilla: cambiar de señal">
          <span
            className={styles.knobCap}
            style={{ transform: `rotate(${(knobIndex + 1) * KNOB_STEP_DEG - 90}deg)` }}
          />
        </button>
        <ul className={styles.lamps}>
          {stations.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                className={styles.lamp}
                data-status={s.status}
                aria-pressed={selected === s.id}
                onClick={() => choose(s.id)}
              >
                <span className={styles.bulb} aria-hidden="true" />
                <span className={styles.lampText}>
                  <span className={styles.lampNum}>Señal {i + 1}</span>
                  <span className={styles.lampTitle}>
                    {s.status === "abierta" && s.title ? (
                      s.title
                    ) : (
                      <>
                        <span aria-hidden="true">— — —</span>
                        <span className={styles.sr}>sin identificar</span>
                      </>
                    )}
                  </span>
                  <span className={styles.lampState}>{STATUS_TEXT[s.status]}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <section ref={screenRef} className={styles.screen} aria-label="Pantalla de la radio">
        {phase === "loading" && <p className={styles.line} role="status">Buscando la estación…</p>}
        {phase === "down" && <p className={styles.line}>La estación está fuera del aire.</p>}
        {phase === "error" && (
          <div className={styles.stack}>
            <p className={styles.line}>No se pudo sintonizar. Revisa tu conexión.</p>
            <button type="button" className={styles.retry} onClick={retry}>
              Reintentar
            </button>
          </div>
        )}
        {phase === "ready" && (
          <>
            {allOpen && <p className={styles.complete}>Transmisión completa</p>}
            {!current && !allOpen && <p className={styles.line}>Elige una señal.</p>}
            {!current && allOpen && <p className={styles.line}>Todas las señales están abiertas. Elige una para oírla.</p>}
            {current?.status === "bloqueada" && (
              <p className={styles.line}>Sin recepción. Esta señal todavía no llega.</p>
            )}
            {current?.status === "disponible" && (
              <div key={current.id}>
                <p className={styles.eyebrow}>
                  Señal {STATION_IDS.indexOf(current.id) + 1} · señal débil
                </p>
                <Challenge id={current.id} onSolved={(next) => solved(current.id, next)} onTune={setTuned} />
              </div>
            )}
            {current?.status === "abierta" && (
              <OpenSignal key={current.id} station={current} reveal={justOpened === current.id} />
            )}
          </>
        )}
      </section>
    </div>
  );
}

function Challenge({
  id,
  onSolved,
  onTune,
}: {
  id: StationId;
  onSolved: (state: RadioState) => void;
  onTune: (freq: number | null) => void;
}) {
  switch (id) {
    case "senal-1":
      return <DialChallenge id={id} onSolved={onSolved} onTune={onTune} />;
    case "senal-2":
      return <FechaChallenge id={id} onSolved={onSolved} />;
    case "senal-3":
      return <TriviaChallenge id={id} onSolved={onSolved} />;
    case "senal-4":
      return <CapsulasChallenge id={id} onSolved={onSolved} />;
    case "senal-5":
      return <CaseteChallenge id={id} onSolved={onSolved} />;
  }
}
