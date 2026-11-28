"use client";

import { useId, useRef } from "react";
import { ReaderSheet } from "./ReaderSheet";
import styles from "./Reader.module.css";

export const FONT_STEPS = [16, 18, 20, 22, 24];
export const LINE_STEPS = [1.5, 1.7, 1.9];
const LINE_LABELS = ["Compacto", "Normal", "Amplio"];

export type ReadMode = "continuous" | "pages";

interface ReaderSettingsProps {
  mode: ReadMode;
  fontSize: number;
  lineHeight: number;
  chapters: { index: number; title: string }[];
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onChapter: (index: number) => void;
  /** Reabre la guía de primera visita */
  onGuide: () => void;
  onChange: (patch: { readingMode?: "vertical" | "horizontal"; fontSize?: number; lineHeight?: number }) => void;
}

/** Botón "Aa" y panel con modo, tamaño de letra, interlineado y capítulos */
export function ReaderSettings({
  mode,
  fontSize,
  lineHeight,
  chapters,
  open,
  onToggle,
  onClose,
  onChapter,
  onGuide,
  onChange,
}: ReaderSettingsProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={styles.barBtn}
        data-tutorial="settings"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-haspopup="dialog"
        aria-label="Configuración de lectura"
        onClick={onToggle}
      >
        <span className={styles.barGlyph} aria-hidden="true">
          Aa
        </span>
        <span className={styles.barLabel} aria-hidden="true">
          Texto
        </span>
      </button>
      {open && (
        <ReaderSheet id={panelId} title="Configuración de lectura" triggerRef={buttonRef} onClose={onClose}>
          <p className={styles.settingsLabel} id={`${panelId}-modo`}>
            Modo
          </p>
          <div className={styles.settingsRow} role="group" aria-labelledby={`${panelId}-modo`}>
            <button
              type="button"
              className={styles.choice}
              aria-pressed={mode === "continuous"}
              onClick={() => onChange({ readingMode: "vertical" })}
            >
              Continuo
            </button>
            <button
              type="button"
              className={styles.choice}
              aria-pressed={mode === "pages"}
              onClick={() => onChange({ readingMode: "horizontal" })}
            >
              Páginas
            </button>
          </div>

          <p className={styles.settingsLabel} id={`${panelId}-letra`}>
            Tamaño de letra
          </p>
          <div className={styles.settingsRow} role="group" aria-labelledby={`${panelId}-letra`}>
            {FONT_STEPS.map((size, i) => (
              <button
                key={size}
                type="button"
                className={styles.choice}
                aria-pressed={fontSize === size}
                aria-label={`${size} píxeles`}
                onClick={() => onChange({ fontSize: size })}
              >
                <span style={{ fontSize: 12 + i * 2 }} aria-hidden="true">
                  A
                </span>
              </button>
            ))}
          </div>

          <p className={styles.settingsLabel} id={`${panelId}-interlineado`}>
            Interlineado
          </p>
          <div className={styles.settingsRow} role="group" aria-labelledby={`${panelId}-interlineado`}>
            {LINE_STEPS.map((value, i) => (
              <button
                key={value}
                type="button"
                className={styles.choice}
                aria-pressed={lineHeight === value}
                onClick={() => onChange({ lineHeight: value })}
              >
                {LINE_LABELS[i]}
              </button>
            ))}
          </div>

          <p className={styles.settingsLabel} id={`${panelId}-capitulos`}>
            Capítulos
          </p>
          <ol className={styles.settingsChapters} aria-labelledby={`${panelId}-capitulos`}>
            {chapters.map((c) => (
              <li key={c.index}>
                <button
                  type="button"
                  className={styles.chapterLink}
                  onClick={() => {
                    onChapter(c.index);
                    onClose();
                  }}
                >
                  {c.index + 1}. {c.title.toLocaleLowerCase("es")}
                </button>
              </li>
            ))}
          </ol>

          <button
            type="button"
            className={styles.guideLink}
            onClick={() => {
              onClose();
              buttonRef.current?.focus();
              onGuide();
            }}
          >
            Ver la guía otra vez
          </button>
        </ReaderSheet>
      )}
    </>
  );
}
