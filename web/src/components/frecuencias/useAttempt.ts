"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AttemptBody, AttemptResult, RadioState, StationId } from "@/lib/frecuencias/contract";
import { sendAttempt } from "./api";

const HINTS: Record<StationId, string> = {
  "senal-1": "Cuando dejes de oír el vaivén, ahí es.",
  "senal-2": "En mi calendario era primavera. Este año.",
  "senal-3": "Unas se cantan, otras se leen.",
  "senal-4": "Cada capítulo cierra con su cápsula.",
  "senal-5": "Mira dónde termina un trazo y hacia dónde va.",
};

const FAILS_BEFORE_HINT = 2;

const storageKey = (id: StationId) => `frecuencias:fallos:${id}`;

/** Solo se llama desde componentes que montan tras la carga en el cliente */
function readFails(id: StationId): number {
  try {
    return Number(window.sessionStorage.getItem(storageKey(id))) || 0;
  } catch {
    return 0;
  }
}

function writeFails(id: StationId, n: number) {
  try {
    window.sessionStorage.setItem(storageKey(id), String(n));
  } catch {
    // Almacenamiento bloqueado: la pista simplemente no aparece
  }
}

/** Envía intentos de un reto, cuenta los fallos de la sesión y entrega la pista cuando toca */
export function useAttempt(id: StationId, onSolved: (state: RadioState) => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<AttemptResult | null>(null);
  const [fails, setFails] = useState(() => readFails(id));
  const abortRef = useRef<AbortController | null>(null);
  const busyRef = useRef(false);

  useEffect(() => () => abortRef.current?.abort(), []);

  const submit = useCallback(
    async (body: AttemptBody) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      setError(null);
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      const res = await sendAttempt(body, ctrl.signal);
      if (ctrl.signal.aborted) return;
      busyRef.current = false;
      setBusy(false);
      if (res.kind === "down") {
        setError("La estación está fuera del aire.");
        return;
      }
      if (res.kind === "error") {
        setError(res.message);
        return;
      }
      setLast(res.data);
      if (res.data.ok) {
        onSolved(res.data.state);
      } else {
        const n = readFails(id) + 1;
        writeFails(id, n);
        setFails(n);
      }
    },
    [id, onSolved],
  );

  return { submit, busy, error, last, hint: fails >= FAILS_BEFORE_HINT ? HINTS[id] : null };
}
