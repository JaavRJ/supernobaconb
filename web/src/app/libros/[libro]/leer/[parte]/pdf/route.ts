import { getBook, getPartMeta, isPartPublished, parsePartSlug, pdfFileName } from "@/lib/book";
import { getPartPdf } from "@/lib/book/pdf";

/**
 * Descarga de una parte en PDF, generada del mismo texto de Firestore que el lector.
 * La generación está en caché dentro de `getPartPdf`; las cabeceras dejan que el CDN la reutilice
 * una hora sin que el navegador se quede con una copia vieja.
 */
export async function GET(_request: Request, ctx: RouteContext<"/libros/[libro]/leer/[parte]/pdf">) {
  const { libro, parte } = await ctx.params;
  const book = await getBook(libro);
  const n = book ? await parsePartSlug(libro, parte) : null;
  const meta = n === null ? undefined : await getPartMeta(libro, n);
  if (!book || n === null || !meta || !isPartPublished(meta, new Date())) {
    return new Response("Esta parte no existe o aún no se publica.", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const bytes = await getPartPdf(book.id, book.title, n);
  if (!bytes) {
    return new Response("No pudimos preparar el PDF ahora. Intenta de nuevo en unos minutos.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Retry-After": "60" },
    });
  }

  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${pdfFileName(book.id, n)}"`,
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
