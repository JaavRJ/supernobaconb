import type { RadioState, StationId } from "@/lib/frecuencias/contract";

export interface ChallengeProps {
  id: StationId;
  /** Se llama con el estado nuevo cuando el servidor acepta la respuesta */
  onSolved: (state: RadioState) => void;
}
