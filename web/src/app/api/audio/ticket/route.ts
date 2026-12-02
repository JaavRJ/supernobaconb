import { parseAudioSource, type TicketRequest } from "@/lib/audio-protegido/contract";
import { MAX_BODY_BYTES, isConfigured, isSameSite, issueTicket, json } from "@/lib/audio-protegido/server";

/** Permiso para una fuente de audio; solo para peticiones de la propia página. */
export async function POST(request: Request) {
  if (!isSameSite(request)) return json({ error: "No permitido." }, 403);
  if (!isConfigured()) return json({ error: "El audio no está configurado." }, 503);

  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return json({ error: "Cuerpo demasiado grande." }, 413);
  let body: Partial<TicketRequest> | null = null;
  try {
    body = JSON.parse(text);
  } catch {}
  const source = body && typeof body.kind === "string" && typeof body.id === "string"
    ? parseAudioSource(`${body.kind}:${body.id}`)
    : null;
  if (!source) return json({ error: "Petición no válida." }, 400);

  return issueTicket(source, request);
}
