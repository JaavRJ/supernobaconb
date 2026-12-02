import { isConfigured, isSameSite, json, serveChunk } from "@/lib/audio-protegido/server";

/** Un trozo cifrado del MP3. Solo con fetch() desde la propia página. */
export async function GET(request: Request, ctx: RouteContext<"/api/audio/trozo/[ticket]/[n]">) {
  if (!isSameSite(request, true)) return json({ error: "No permitido." }, 403);
  if (!isConfigured()) return json({ error: "El audio no está configurado." }, 503);
  const { ticket, n } = await ctx.params;
  return serveChunk(ticket, n, request);
}
