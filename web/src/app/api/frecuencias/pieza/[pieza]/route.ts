import { CASSETTE_PIECES, type WavePiece } from "@/lib/frecuencias/contract";
import {
  isAvailable,
  isConfigured,
  json,
  loadAudio,
  pieceFile,
  readProgress,
} from "@/lib/frecuencias/server";

/** Tramo de onda del casete (letra a–h), sin audio. Solo si senal-5 está disponible o abierta. */
export async function GET(request: Request, ctx: RouteContext<"/api/frecuencias/pieza/[pieza]">) {
  const { pieza } = await ctx.params;
  if (!(CASSETTE_PIECES as readonly string[]).includes(pieza)) return json({ error: "No existe." }, 404);
  if (!isConfigured()) return json({ error: "La radio no está configurada." }, 503);

  const opened = readProgress(request);
  if (!opened.has("senal-5") && !isAvailable("senal-5", opened)) return json({ error: "Señal cerrada." }, 403);

  const file = pieceFile(pieza);
  const data = file === null ? null : await loadAudio(`pieza-${file}`);
  if (!data) return json({ error: "La radio no está configurada." }, 503);
  const body: WavePiece = { points: JSON.parse(data.toString("utf8")) };
  return json(body, 200, { Vary: "Cookie", "X-Robots-Tag": "noindex" });
}
