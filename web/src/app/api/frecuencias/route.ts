import { STATIONS, STATION_IDS, type AttemptResult } from "@/lib/frecuencias/contract";
import {
  MAX_BODY_BYTES,
  buildState,
  check,
  isAvailable,
  isConfigured,
  json,
  parseAttempt,
  progressCookie,
  readProgress,
} from "@/lib/frecuencias/server";

const NOT_CONFIGURED = { error: "La radio no está configurada." };

/** Estado de las cinco señales según la cookie de progreso */
export async function GET(request: Request) {
  if (!isConfigured()) return json(NOT_CONFIGURED, 503);
  return json(buildState(readProgress(request)), 200, { Vary: "Cookie" });
}

/** Intento de un reto. La respuesta correcta nunca sale del servidor; solo si acertó y pistas. */
export async function POST(request: Request) {
  if (!isConfigured()) return json(NOT_CONFIGURED, 503);

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return json({ error: "Solicitud demasiado grande." }, 400);
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return json({ error: "Solicitud demasiado grande." }, 400);

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return json({ error: "Solicitud no válida." }, 400);
  }
  const attempt = parseAttempt(raw);
  if (!attempt) return json({ error: "Respuesta mal formada." }, 400);

  const station = STATION_IDS.find((id) => STATIONS[id].challenge === attempt.kind)!;
  const opened = readProgress(request);

  if (!opened.has(station) && !isAvailable(station, opened)) {
    return json({ error: "Esa señal todavía está bloqueada." }, 403);
  }
  if (opened.has(station)) {
    return json({ ok: true, state: buildState(opened) } satisfies AttemptResult, 200, { Vary: "Cookie" });
  }

  const verdict = check(attempt.kind, attempt.answer);
  if (!verdict) return json(NOT_CONFIGURED, 503);

  if (!verdict.ok) {
    return json({ ...verdict, state: buildState(opened) } satisfies AttemptResult, 200, { Vary: "Cookie" });
  }

  opened.add(station);
  return json({ ok: true, state: buildState(opened) } satisfies AttemptResult, 200, {
    "Set-Cookie": progressCookie(opened),
    Vary: "Cookie",
  });
}
