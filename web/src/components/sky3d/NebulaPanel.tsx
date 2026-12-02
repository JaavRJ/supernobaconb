"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { withBasePath } from "@/lib/base-path";
import type { SkySignal } from "../sky/meta";
import type { SceneInsets } from "./contract";
import { Sheet } from "./Sheet";
import styles from "./SkyMapView.module.css";

interface NebulaPanelProps {
  signal: SkySignal | null;
  /** Ruta a la que lleva la señal (interna, sin basePath) */
  href?: string;
  reduced: boolean;
  narrow: boolean;
  onInsets: (insets: SceneInsets) => void;
  onClose: () => void;
}

const TYPE_INTERVAL_MS = 45;

function describe(signal: SkySignal | null): string {
  if (!signal) return "Sin señal por ahora.";
  if (signal.kind === "frase") return `Transmisión interceptada: ${signal.content}`;
  if (signal.kind === "imagen") return `Transmisión interceptada: imagen. ${signal.alt ?? ""}`.trim();
  return `Transmisión interceptada: video. ${signal.alt ?? ""}`.trim();
}

/** Panel "Transmisión interceptada" de una nebulosa. Nunca muestra su alias ni nada de lo que oculta */
export function NebulaPanel({ signal, href, reduced, narrow, onInsets, onClose }: NebulaPanelProps) {
  const titleId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const phrase = signal?.kind === "frase" ? signal.content : "";
  const [typed, setTyped] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    // La región en vivo ya existe vacía; el texto entra después para que se anuncie
    const timer = window.setTimeout(() => setAnnouncement(describe(signal)), 100);
    return () => window.clearTimeout(timer);
  }, [signal]);

  useEffect(() => {
    if (reduced || !phrase) return;
    let count = 0;
    const timer = window.setInterval(() => {
      count += 1;
      setTyped(count);
      if (count >= phrase.length) window.clearInterval(timer);
    }, TYPE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [reduced, phrase]);

  const shown = reduced ? phrase : phrase.slice(0, typed);
  const external = href !== undefined && /^https?:\/\//.test(href);

  return (
    <Sheet narrow={narrow} labelledBy={titleId} onInsets={onInsets}>
      <h2 ref={titleRef} id={titleId} tabIndex={-1} className={styles.signalTitle}>
        Transmisión interceptada
      </h2>
      <div className={styles.signalBody}>
        {!signal && <p className={styles.signalText}>Sin señal por ahora.</p>}
        {signal?.kind === "frase" && (
          <p className={styles.signalText} aria-hidden="true">
            {shown}
            {shown.length < phrase.length && <span className={styles.caret}>_</span>}
          </p>
        )}
        {signal?.kind === "imagen" && (
          // La URL de la señal es arbitraria y cambia con el tiempo; no pasa por next/image
          // eslint-disable-next-line @next/next/no-img-element
          <img className={styles.signalMedia} src={withBasePath(signal.content)} alt={signal.alt ?? ""} draggable={false} />
        )}
        {signal?.kind === "video" && (
          <video
            className={styles.signalMedia}
            src={withBasePath(signal.content)}
            muted
            loop
            playsInline
            autoPlay={!reduced}
            controls={reduced}
            aria-label={signal.alt}
          />
        )}
      </div>
      <div className={styles.srOnly} aria-live="polite">
        {announcement}
      </div>
      <div className={styles.actions}>
        {href &&
          (external ? (
            <a className={styles.action} href={href}>
              Seguir la señal →
            </a>
          ) : (
            <Link className={styles.action} href={href} prefetch={false}>
              Seguir la señal →
            </Link>
          ))}
        <button type="button" className={styles.action} onClick={onClose}>
          Cerrar
        </button>
      </div>
    </Sheet>
  );
}
