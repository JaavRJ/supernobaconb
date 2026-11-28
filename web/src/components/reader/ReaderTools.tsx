"use client";

import { useId, useRef, useState } from "react";
import { SignInButton } from "@/components/auth/SignInButton";
import { withBasePath } from "@/lib/base-path";
import { bookLabel, pdfFileName, pdfHref } from "@/lib/book/paths";
import { useAuth, useBook, useBookmarks, useQuotes, type Bookmark, type Quote } from "@/lib/reader";
import { useHydrated } from "./useHydrated";
import { copyToClipboard, quoteWithSource } from "./clipboard";
import { QuoteCardDialog, type QuoteCardTarget } from "./QuoteCardDialog";
import { ReaderSheet } from "./ReaderSheet";
import {
  IconBookmark,
  IconCheck,
  IconCopy,
  IconDownload,
  IconGo,
  IconImage,
  IconList,
  IconTrash,
} from "./readerIcons";
import styles from "./Reader.module.css";

/** Un marcador cuenta como "aquí" si está a menos de este avance del capítulo */
const NEAR = 0.04;

interface ReaderToolsProps {
  partNumber: number;
  partTitle: string;
  chapters: { index: number; title: string }[];
  /** Punto de lectura actual */
  where: { chapter: number; progress: number };
  pageNumber: number;
  /** El panel de citas lo abre y cierra el lector, para que solo haya uno a la vez */
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onGoBookmark: (bookmark: Bookmark) => void;
  onGoQuote: (quote: Quote) => void;
}

/** Botones finos de la barra: marcador del punto actual y panel "Mis citas y marcadores" */
export function ReaderTools({
  partNumber,
  partTitle,
  chapters,
  where,
  pageNumber,
  open,
  onToggle,
  onClose,
  onGoBookmark,
  onGoQuote,
}: ReaderToolsProps) {
  const { bookmarks, save: saveBookmark, remove: removeBookmark } = useBookmarks(partNumber);
  const { quotes, remove: removeQuote } = useQuotes(partNumber);
  const { user, configured, loading } = useAuth();
  const book = useBook();

  const [copied, setCopied] = useState<string | null>(null);
  /** Cita o marcador que espera la confirmación para borrarse */
  const [confirming, setConfirming] = useState<string | null>(null);
  const [card, setCard] = useState<QuoteCardTarget | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const nearby = bookmarks.filter(
    (b) => b.chapterIndex === where.chapter && Math.abs((b.progress ?? 0) - where.progress) < NEAR,
  );
  const hydrated = useHydrated();
  const marked = hydrated && nearby.length > 0;

  const toggleBookmark = () => {
    if (marked) {
      nearby.forEach((b) => void removeBookmark(b.id));
      return;
    }
    void saveBookmark({
      partNumber,
      chapterIndex: where.chapter,
      pageNumber,
      progress: where.progress,
    });
  };

  const chapterName = (index: number | undefined) => {
    const c = chapters.find((x) => x.index === (index ?? 0));
    return c ? `${c.index + 1}. ${c.title.toLocaleLowerCase("es")}` : "";
  };

  const copyQuote = async (q: Quote) => {
    if (await copyToClipboard(quoteWithSource(q.text, q.partNumber, bookLabel(book.id, book.title)))) {
      setCopied(q.id);
      setTimeout(() => setCopied((c) => (c === q.id ? null : c)), 1400);
    }
  };

  const go = (action: () => void) => {
    onClose();
    action();
  };

  const sortedBookmarks = [...bookmarks].sort(
    (a, b) => a.chapterIndex - b.chapterIndex || (a.progress ?? 0) - (b.progress ?? 0),
  );
  const sortedQuotes = [...quotes].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  /** Pide confirmar el borrado en la misma fila; el segundo toque lo ejecuta */
  const deleteRow = (id: string, label: string, onConfirm: () => void) =>
    confirming === id ? (
      <div className={styles.confirm} role="group" aria-label={label}>
        <p className={styles.confirmText}>{label}</p>
        <button
          type="button"
          className={`${styles.act} ${styles.actDanger}`}
          autoFocus
          onClick={() => {
            setConfirming(null);
            onConfirm();
          }}
        >
          <IconTrash />
          Sí, borrar
        </button>
        <button type="button" className={styles.act} onClick={() => setConfirming(null)}>
          Cancelar
        </button>
      </div>
    ) : null;

  return (
    <>
      <button
        type="button"
        className={styles.barBtn}
        data-tutorial="bookmark"
        aria-pressed={marked}
        aria-label={marked ? "Quitar el marcador de este punto" : "Poner un marcador en este punto"}
        title={marked ? "Quitar marcador" : "Poner marcador"}
        onClick={toggleBookmark}
      >
        <IconBookmark size={18} filled={marked} className={styles.barIcon} />
        <span className={styles.barLabel} aria-hidden="true">
          {marked ? "Marcado" : "Marcar"}
        </span>
      </button>

      <a
        className={styles.barBtn}
        data-tutorial="download"
        href={withBasePath(pdfHref(book.id, partNumber))}
        download={pdfFileName(book.id, partNumber)}
        aria-label={`Descargar la Parte ${partNumber} en PDF`}
        title="Descargar en PDF"
      >
        <IconDownload size={18} className={styles.barIcon} />
        <span className={styles.barLabel} aria-hidden="true">
          PDF
        </span>
      </a>

      <button
        ref={buttonRef}
        type="button"
        className={styles.barBtn}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-haspopup="dialog"
        aria-label="Mis citas y marcadores"
        title="Mis citas y marcadores"
        onClick={onToggle}
      >
        <IconList size={18} className={styles.barIcon} />
        <span className={styles.barLabel} aria-hidden="true">
          Mis citas
        </span>
      </button>

      {open && (
        <ReaderSheet id={panelId} title="Mis citas y marcadores" triggerRef={buttonRef} onClose={onClose} wide>
          <section aria-labelledby={`${panelId}-marcadores`}>
            <h3 className={styles.libraryTitle} id={`${panelId}-marcadores`}>
              Marcadores
            </h3>
            {sortedBookmarks.length === 0 ? (
              <p className={styles.libraryEmpty}>
                Aún no tienes marcadores. Toca el marcador de la barra para guardar el punto donde vas.
              </p>
            ) : (
              <ul className={styles.libraryList} role="list">
                {sortedBookmarks.map((b) => (
                  <li key={b.id} className={styles.libraryCard}>
                    <p className={styles.libraryMeta}>
                      <span>{chapterName(b.chapterIndex)}</span> · {Math.round((b.progress ?? 0) * 100)} % del capítulo
                    </p>
                    {deleteRow(b.id, "¿Borrar este marcador?", () => void removeBookmark(b.id)) ?? (
                      <div className={styles.acts}>
                        <button type="button" className={styles.act} onClick={() => go(() => onGoBookmark(b))}>
                          <IconGo />
                          Ir
                        </button>
                        <button
                          type="button"
                          className={`${styles.act} ${styles.actDestructive}`}
                          aria-label={`Borrar el marcador de ${chapterName(b.chapterIndex)}`}
                          onClick={() => setConfirming(b.id)}
                        >
                          <IconTrash />
                          Borrar
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby={`${panelId}-citas`}>
            <h3 className={styles.libraryTitle} id={`${panelId}-citas`}>
              Citas
            </h3>
            {sortedQuotes.length === 0 ? (
              <p className={styles.libraryEmpty}>
                Aún no tienes citas. Selecciona un texto en la lectura y elige “Guardar cita”.
              </p>
            ) : (
              <ul className={styles.libraryList} role="list">
                {sortedQuotes.map((q) => (
                  <li key={q.id} className={styles.libraryCard} data-quote>
                    <p className={styles.quoteText}>“{q.text}”</p>
                    <p className={styles.libraryMeta}>
                      {q.chapterTitle ? q.chapterTitle.toLocaleLowerCase("es") : chapterName(q.chapterIndex)}
                    </p>
                    {deleteRow(q.id, "¿Borrar esta cita?", () => void removeQuote(q.id)) ?? (
                      <div className={styles.acts}>
                        <button
                          type="button"
                          className={styles.act}
                          aria-label="Ir a la cita en el texto"
                          onClick={() => go(() => onGoQuote(q))}
                        >
                          <IconGo />
                          Ir
                        </button>
                        <button
                          type="button"
                          className={styles.act}
                          aria-label="Copiar la cita"
                          onClick={() => void copyQuote(q)}
                        >
                          {copied === q.id ? <IconCheck /> : <IconCopy />}
                          {copied === q.id ? "Copiada" : "Copiar"}
                        </button>
                        <button
                          type="button"
                          className={styles.act}
                          aria-label="Crear una imagen con la cita"
                          onClick={() => {
                            onClose();
                            setCard({ text: q.text, partNumber: q.partNumber, partTitle: q.partTitle || partTitle });
                          }}
                        >
                          <IconImage />
                          Imagen
                        </button>
                        <button
                          type="button"
                          className={`${styles.act} ${styles.actDestructive}`}
                          aria-label="Borrar la cita"
                          onClick={() => setConfirming(q.id)}
                        >
                          <IconTrash />
                          Borrar
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {configured && !loading && (
            <div className={styles.libraryAccount}>
              <p>
                {user
                  ? "Tus citas, marcadores y avance se guardan en tu cuenta"
                  : "Inicia sesión para guardarlo en tu cuenta"}
              </p>
              <SignInButton />
            </div>
          )}
        </ReaderSheet>
      )}

      {card && (
        <QuoteCardDialog
          {...card}
          onClose={() => {
            setCard(null);
            buttonRef.current?.focus();
          }}
        />
      )}
    </>
  );
}
