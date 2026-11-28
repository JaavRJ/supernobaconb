import { notFound } from "next/navigation";
import { BookIndex } from "@/components/reader/BookIndex";
import { BduemEra } from "@/components/era/BduemEra";
import { EraTheme } from "@/components/theme/EraTheme";
import { getBook, getBookEra, getBookIds } from "@/lib/book";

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
  return { title: book?.title, description: book?.summary };
}

export default async function BookPage({ params }: PageProps<"/libros/[libro]">) {
  const { libro } = await params;
  const book = await getBook(libro);
  if (!book) notFound();

  // BDUEM tiene su experiencia de era; los demás libros, un índice sencillo con la base radiante
  const era = getBookEra(book);
  return (
    <EraTheme era={era}>{era ? <BduemEra era={era} /> : <BookIndex book={book} />}</EraTheme>
  );
}
