"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useBook } from "@/lib/reader";
import { QUOTE_CARD_VARIANTS, renderQuoteCard, type QuoteCardVariant } from "@/lib/reader/quoteCard";
import styles from "./QuoteCardDialog.module.css";

export interface QuoteCardTarget {
  text: string;
  partNumber: number;
  partTitle: string;
}

interface QuoteCardDialogProps extends QuoteCardTarget {
  onClose: () => void;
}

interface Rendered {
  key: string;
  url?: string;
  blob?: Blob;
  canShare?: boolean;
  failed?: boolean;
}

const ICON = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
} as const;

function IconClose() {
  return (
    <svg {...ICON} width={20} height={20}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

function IconShare() {
  return (
    <svg {...ICON}>
      <path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6" />
    </svg>
  );
}

function IconDownload() {
  return (
    <svg {...ICON}>
      <path d="M12 4v11M8 11l4 4 4-4M5 19h14" />
    </svg>
  );
}

function IconCopy() {
  return (
    <svg {...ICON}>
      <rect x="8.5" y="8.5" width="10.5" height="10.5" rx="1.5" />
      <path d="M15.5 8.5V6A1.5 1.5 0 0 0 14 4.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" />
    </svg>
  );
}

/** Vista previa modal de la tarjeta de cita: elegir variante, compartir como archivo, descargar o copiar */
export function QuoteCardDialog({ text, partNumber, partTitle, onClose }: QuoteCardDialogProps) {
  const book = useBook();
  const shareTitle = book.title;
  const fileName = `cita-${book.id}.png`;
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [variant, setVariant] = useState<QuoteCardVariant>("noche");
  const [rendered, setRendered] = useState<Rendered | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState("");
  // El diálogo solo se monta tras un clic, así que ya hay navegador al decidir
  const [canCopy] = useState(
    () => typeof ClipboardItem !== "undefined" && typeof navigator.clipboard?.write === "function",
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
  }, []);

  const key = `${variant}|${text}|${partNumber}|${partTitle}|${book.title}|${attempt}`;

  useEffect(() => {
    let cancelled = false;
    let url: string | undefined;
    renderQuoteCard({ text, partNumber, partTitle, bookTitle: book.title, variant })
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        const file = new File([blob], fileName, { type: "image/png" });
        const canShare = typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
        setRendered({ key, url, blob, canShare });
      })
      .catch(() => {
        if (!cancelled) setRendered({ key, failed: true });
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [key, text, partNumber, partTitle, book.title, variant, fileName]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 2500);
    return () => clearTimeout(timer);
  }, [notice]);

  const ready = rendered && rendered.key === key ? rendered : null;
  const failed = Boolean(ready?.failed);

  const share = async () => {
    if (!ready?.blob) return;
    try {
      await navigator.share({
        title: shareTitle,
        files: [new File([ready.blob], fileName, { type: "image/png" })],
      });
    } catch {
      // Compartir cancelado por la persona lectora
    }
  };

  const copy = async () => {
    if (!ready?.blob) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": ready.blob })]);
      setNotice("Imagen copiada");
    } catch {
      setNotice("No se pudo copiar la imagen");
    }
  };

  const downloadClass = ready?.canShare ? styles.secondary : styles.primary;

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <header className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          Compartir cita
        </h2>
        <button type="button" className={styles.close} aria-label="Cerrar" onClick={onClose}>
          <IconClose />
        </button>
      </header>

      <div className={styles.stage}>
        {ready?.url ? (
          // eslint-disable-next-line @next/next/no-img-element -- imagen generada en el navegador (blob)
          <img className={styles.preview} src={ready.url} alt={`Tarjeta con la cita: ${text}`} width={1080} height={1920} />
        ) : failed ? (
          <div className={styles.placeholder} role="alert">
            <p>No se pudo preparar la imagen.</p>
            <button type="button" className={styles.secondary} onClick={() => setAttempt((n) => n + 1)}>
              Reintentar
            </button>
          </div>
        ) : (
          <p className={styles.placeholder} role="status">
            <span className={styles.spinner} aria-hidden="true" />
            Preparando la tarjeta…
          </p>
        )}
      </div>

      <div className={styles.variants} role="group" aria-label="Variante de la tarjeta">
        {QUOTE_CARD_VARIANTS.map((v) => (
          <button
            key={v.id}
            type="button"
            className={styles.variant}
            aria-pressed={variant === v.id}
            onClick={() => setVariant(v.id)}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className={styles.actions}>
        {ready?.canShare && (
          <button type="button" className={styles.primary} onClick={() => void share()}>
            <IconShare />
            Compartir
          </button>
        )}
        {ready?.url && (
          <div className={ready.canShare || canCopy ? styles.row : styles.single}>
            <a className={downloadClass} href={ready.url} download={fileName}>
              <IconDownload />
              Descargar
            </a>
            {canCopy && (
              <button type="button" className={styles.secondary} onClick={() => void copy()}>
                <IconCopy />
                Copiar imagen
              </button>
            )}
          </div>
        )}
      </div>
      <p className={styles.notice} role="status" aria-live="polite">
        {notice}
      </p>
    </dialog>
  );
}
