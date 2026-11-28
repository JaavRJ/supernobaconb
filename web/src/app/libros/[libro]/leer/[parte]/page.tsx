import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PartFallback, PartView } from "@/components/reader/PartView";
import { EraTheme } from "@/components/theme/EraTheme";
import { ReaderDataProvider } from "@/lib/reader";
import { getBook, getBookEra, getBookIds, getBookParts, getPartMeta, parsePartSlug, partHref, partSlug } from "@/lib/book";
import { pageMetadata } from "@/lib/seo/metadata";

/** La primera visita a un slug no listado espera la página completa (y su 404) */
export const ensureStatic = "navigation";

/** Los slugs se conocen de antemano y el 404 de los desconocidos depende de `params`, así que la ruta puede bloquear al navegar */
export const instant = false;

export async function generateStaticParams() {
  const ids = await getBookIds();
  const perBook = await Promise.all(
    ids.map(async (libro) => (await getBookParts(libro)).map((p) => ({ libro, parte: partSlug(p.number) }))),
  );
  return perBook.flat();
}

export async function generateMetadata({ params }: PageProps<"/libros/[libro]/leer/[parte]">) {
  const { libro, parte } = await params;
  const book = await getBook(libro);
  const n = book ? await parsePartSlug(libro, parte) : null;
  const meta = n === null ? undefined : await getPartMeta(libro, n);
  if (!book || !meta) return {};
  return pageMetadata({
    title: `Parte ${meta.number}: ${meta.title} — ${book.title}`,
    absoluteTitle: true,
    description: meta.subtitle ? `${book.title}. ${meta.subtitle}.` : book.title,
    path: partHref(book.id, meta.number),
    image: book.coverUrl ? { url: book.coverUrl, alt: `Portada de ${book.title}` } : undefined,
    type: "article",
  });
}

export default async function ReadPartPage({ params }: PageProps<"/libros/[libro]/leer/[parte]">) {
  const { libro, parte } = await params;
  const book = await getBook(libro);
  if (!book) notFound();
  const n = await parsePartSlug(libro, parte);
  const meta = n === null ? undefined : await getPartMeta(libro, n);
  if (n === null || !meta) notFound();

  return (
    <EraTheme era={getBookEra(book)}>
      <ReaderDataProvider book={{ id: book.id, title: book.title }}>
        <Suspense fallback={<PartFallback meta={meta} />}>
          <PartView bookId={book.id} partNumber={n} />
        </Suspense>
      </ReaderDataProvider>
    </EraTheme>
  );
}
