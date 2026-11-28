import { notFound } from "next/navigation";
import { BookIndex } from "@/components/reader/BookIndex";
import { BduemEra } from "@/components/era/BduemEra";
import { JsonLd } from "@/components/seo/JsonLd";
import { EraTheme } from "@/components/theme/EraTheme";
import { getBook, getBookEra, getBookIds } from "@/lib/book";
import { pageMetadata } from "@/lib/seo/metadata";
import { bookSchema } from "@/lib/seo/schema";

/** La primera visita a un slug no listado espera la página completa (y su 404) */
export const ensureStatic = "navigation";

/** Los slugs se conocen de antemano y el 404 de los desconocidos depende de `params`, así que la ruta puede bloquear al navegar */
export const instant = false;

export async function generateStaticParams() {
  return (await getBookIds()).map((libro) => ({ libro }));
}

export async function generateMetadata({ params }: PageProps<"/libros/[libro]">) {
  const { libro } = await params;
  const book = await getBook(libro);
  if (!book) return {};
  return pageMetadata({
    title: book.title,
    description: book.summary,
    path: book.href,
    image: book.coverUrl ? { url: book.coverUrl, alt: `Portada de ${book.title}` } : undefined,
    type: "book",
  });
}

export default async function BookPage({ params }: PageProps<"/libros/[libro]">) {
  const { libro } = await params;
  const book = await getBook(libro);
  if (!book) notFound();

  // BDUEM tiene su experiencia de era; los demás libros, un índice sencillo con la base radiante
  const era = getBookEra(book);
  return (
    <EraTheme era={era}>
      <JsonLd data={bookSchema(book)} />
      {era ? <BduemEra era={era} /> : <BookIndex book={book} />}
    </EraTheme>
  );
}
