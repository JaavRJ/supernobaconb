import { STATION_IDS, type StationId } from "@/lib/frecuencias/contract";
import { audioResponse, isConfigured, json, loadAudio, readProgress } from "@/lib/frecuencias/server";

/** Audio de una señal abierta. Sin la cookie de progreso no se entrega nada. */
export async function GET(request: Request, ctx: RouteContext<"/api/frecuencias/audio/[id]">) {
  const { id } = await ctx.params;
  if (!(STATION_IDS as readonly string[]).includes(id)) return json({ error: "No existe." }, 404);
  if (!isConfigured()) return json({ error: "La radio no está configurada." }, 503);

  if (!readProgress(request).has(id as StationId)) return json({ error: "Señal cerrada." }, 403);

  const data = await loadAudio(id as StationId);
  if (!data) return json({ error: "La radio no está configurada." }, 503);
  return audioResponse(request, data);
}
