import { kitLang } from "@/lib/press/files";
import { getPressKit } from "@/lib/press/pdf";

/**
 * Kit de prensa en PDF, armado con el contenido actual del sitio. La generación está en caché dentro de
 * `getPressKit` y cambia con los datos; el CDN y el navegador siempre preguntan por la versión al día.
 */
export async function GET(_request: Request, ctx: RouteContext<"/prensa/[archivo]">) {
  const { archivo } = await ctx.params;
  const lang = kitLang(archivo);
  if (!lang) {
    return new Response("Este archivo no existe.", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  const bytes = await getPressKit(lang);
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${archivo}"`,
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
