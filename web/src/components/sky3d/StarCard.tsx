"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import { withBasePath } from "@/lib/base-path";
import { INCOMING_THREAD_LABELS, THREAD_LABELS } from "../sky/meta";
import type { SceneInsets } from "./contract";
import type { MapStar, MapThread } from "./layout3d";
import { Sheet } from "./Sheet";
import styles from "./SkyMapView.module.css";

interface StarCardProps {
  star: MapStar;
  threads: readonly MapThread[];
  /** Título de cada obra por id, para nombrar el otro extremo de un hilo */
  titles: ReadonlyMap<string, string>;
  narrow: boolean;
  onInsets: (insets: SceneInsets) => void;
  onClose: () => void;
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Ficha fija de una obra, luna o parte: portada, datos, hilos y la entrada a su página */
export function StarCard({ star, threads, titles, narrow, onInsets, onClose }: StarCardProps) {
  const titleId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);

  // Al abrir, el foco va al título
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  const links = threads.flatMap((t) => {
    if (t.from === star.id) {
      const other = titles.get(t.to);
      return other ? [{ id: t.id, text: `${capitalize(THREAD_LABELS[t.kind])}: ${other}`, note: t.note }] : [];
    }
    if (t.to === star.id) {
      const other = titles.get(t.from);
      return other ? [{ id: t.id, text: `${INCOMING_THREAD_LABELS[t.kind]}: ${other}`, note: t.note }] : [];
    }
    return [];
  });

  const isPart = star.kind === "part";

  return (
    <Sheet narrow={narrow} labelledBy={titleId} onInsets={onInsets}>
      {star.coverUrl && (
        <Image
          src={withBasePath(star.coverUrl)}
          alt=""
          width={224}
          height={224}
          sizes="112px"
          draggable={false}
          className={styles.cover}
        />
      )}
      <h2 ref={titleRef} id={titleId} tabIndex={-1} className={styles.sheetTitle}>
        {star.title}
      </h2>
      <p className={styles.meta}>
        {star.typeLabel} ·{" "}
        {star.dateIso ? <time dateTime={star.dateIso}>{star.dateLabel}</time> : star.dateLabel}
      </p>
      {links.length > 0 && (
        <ul className={styles.threadList} aria-label="Conectado con">
          {links.map((l) => (
            <li key={l.id}>
              {l.text}
              {l.note && <span className={styles.threadNote}> — {l.note}</span>}
            </li>
          ))}
        </ul>
      )}
      <div className={styles.actions}>
        {star.href ? (
          <Link href={star.href} prefetch={false} className={`${styles.action} ${styles.actionPrimary}`}>
            {isPart ? "Leer esta parte" : "Abrir obra"}
          </Link>
        ) : (
          <p className={styles.meta}>
            {isPart ? `Se publica el ${star.dateLabel}` : "Todavía no tiene página."}
          </p>
        )}
        <button type="button" className={styles.action} onClick={onClose}>
          Cerrar
        </button>
      </div>
    </Sheet>
  );
}
