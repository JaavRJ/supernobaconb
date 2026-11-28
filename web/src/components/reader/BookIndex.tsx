import Link from "next/link";
import { Suspense } from "react";
import { getBookParts, isPartPublished, partHref } from "@/lib/book";
import { scheduledCacheLife } from "@/lib/schedule";
import type { Work } from "@/types/content";
import { formatReleaseDate } from "./format";
import styles from "./BookIndex.module.css";

/** La hora actual se lee dentro de un caché que vence en la siguiente publicación: así la página no se renderiza en cada petición */
async function getPublishedPartNumbers(bookId: string): Promise<number[]> {
  "use cache";
  await scheduledCacheLife();
  const now = new Date();
  return (await getBookParts(bookId)).filter((p) => isPartPublished(p, now)).map((p) => p.number);
}

async function Parts({ book, parts }: { book: Work; parts: NonNullable<Work["parts"]> }) {
  const published = new Set(await getPublishedPartNumbers(book.id));
  const first = parts.find((p) => published.has(p.number));
  return (
    <>
      <ol className={styles.index} role="list">
        {parts.map((p) => {
          const content = (
            <>
              <span className={styles.partNo}>{p.number}.</span> {p.title}
              {p.subtitle && <small>{p.subtitle}</small>}
            </>
          );
          return published.has(p.number) ? (
            <li key={p.number}>
              <Link href={partHref(book.id, p.number)} className={styles.partLink}>
                {content}
              </Link>
            </li>
          ) : (
            <li key={p.number} className={styles.pending}>
              {content}
              <small>se publica el {formatReleaseDate(p.releaseDate)}</small>
            </li>
          );
        })}
      </ol>
      {first && (
        <Link href={partHref(book.id, first.number)} className={styles.btn}>
          Leer la Parte {first.number}
        </Link>
      )}
    </>
  );
}

/** Página de un libro sin experiencia propia: título, resumen y el índice de sus partes (base radiante) */
export function BookIndex({ book }: { book: Work }) {
  const parts = book.parts ?? [];
  const year = book.releaseDate?.slice(0, 4);
  const meta = [
    "Libro",
    parts.length > 0 ? `${parts.length} ${parts.length === 1 ? "parte" : "partes"}` : null,
    year ?? null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{book.title}</h1>
        <p className={styles.meta}>{meta}</p>
        {book.summary && <p className={styles.summary}>{book.summary}</p>}
      </header>
      {parts.length > 0 ? (
        <section className={styles.parts} aria-label="Partes del libro">
          {/* Si la publicación está a menos de 5 min, el caché es de petición y Next exige Suspense */}
          <Suspense fallback={null}>
            <Parts book={book} parts={parts} />
          </Suspense>
        </section>
      ) : (
        <p className={styles.empty}>Este libro todavía no tiene partes publicadas.</p>
      )}
      <Link href="/libros" className={styles.back}>
        ← Literatura
      </Link>
    </div>
  );
}
