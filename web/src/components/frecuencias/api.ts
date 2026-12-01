import { withBasePath } from "@/lib/base-path";
import { API, type AttemptBody, type AttemptResult, type RadioState } from "@/lib/frecuencias/contract";

export type ApiResult<T> =
  | { kind: "ok"; data: T }
  | { kind: "down" }
  | { kind: "error"; message: string };

const GENERIC_ERROR = "No se pudo completar. Intenta otra vez.";

async function call<T>(init: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(withBasePath(API.state), { ...init, cache: "no-store", credentials: "same-origin" });
    if (res.status === 503) return { kind: "down" };
    const json: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const message =
        json && typeof json === "object" && "error" in json && typeof json.error === "string"
          ? json.error
          : GENERIC_ERROR;
      return { kind: "error", message };
    }
    return { kind: "ok", data: json as T };
  } catch {
    return { kind: "error", message: "Sin conexión con la estación." };
  }
}

export function loadState(signal: AbortSignal) {
  return call<RadioState>({ signal });
}

export function sendAttempt(body: AttemptBody, signal: AbortSignal) {
  return call<AttemptResult>({
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
}
