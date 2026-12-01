/** Contrato entre el radio, la terminal y el servidor. Lo importa el cliente: aquí no van respuestas, títulos ni secretos. */
export const STATION_IDS = ["senal-1", "senal-2", "senal-3", "senal-4", "senal-5"] as const;
export type StationId = (typeof STATION_IDS)[number];

export type ChallengeKind = "dial" | "fecha" | "trivia" | "capsulas" | "casete";

/** Nombre con el que cada señal aparece en la terminal. La segunda no lleva título porque sería su respuesta. */
export const STATIONS: Record<StationId, { file: string; challenge: ChallengeKind }> = {
  "senal-1": { file: "personaje.sig", challenge: "dial" },
  "senal-2": { file: "sin_nombre.sig", challenge: "fecha" },
  "senal-3": { file: "para_racca.sig", challenge: "trivia" },
  "senal-4": { file: "para_lucas_g.sig", challenge: "capsulas" },
  "senal-5": { file: "brillo.sig", challenge: "casete" },
};

/** "abierta": resuelta · "disponible": se puede jugar · "bloqueada": faltan otras antes */
export type StationStatus = "abierta" | "disponible" | "bloqueada";

export interface StationState {
  id: StationId;
  status: StationStatus;
  /** Solo cuando está abierta */
  title: string | null;
  note: string | null;
}

/** GET /api/frecuencias */
export interface RadioState {
  stations: StationState[];
}

export type Answers = {
  dial: { frequency: number };
  fecha: { day: number; month: number; year: number };
  /** Índice de la opción elegida por pregunta, en el orden de TRIVIA */
  trivia: { choices: number[] };
  /** Las horas, del capítulo 1 al 4 */
  capsulas: { order: string[] };
  /** Los ids de pieza, de la primera a la última */
  casete: { order: string[] };
};

/** Cuerpo de POST /api/frecuencias */
export type AttemptBody = { [K in ChallengeKind]: { challenge: K; answer: Answers[K] } }[ChallengeKind];

export type Heat = "frio" | "tibio" | "caliente" | "exacto";

/** Respuesta 200 de POST, tanto si acierta como si no. Los errores 4xx y 5xx traen { error: string }. */
export interface AttemptResult {
  ok: boolean;
  state: RadioState;
  /** Solo en "fecha", al fallar */
  heat?: { day: Heat; month: Heat; year: Heat };
  /** Solo en "capsulas" y "casete", al fallar: cuántos van en su lugar */
  correct?: number;
}

/** Rutas sin basePath: en el cliente pasan por withBasePath */
export const API = {
  state: "/api/frecuencias",
  /** MP3 con Range; 403 si la señal no está abierta */
  audio: (id: StationId) => `/api/frecuencias/audio/${id}`,
  /** Onda de un tramo del casete (WavePiece); 403 si senal-5 está bloqueada */
  piece: (piece: string) => `/api/frecuencias/pieza/${piece}`,
};

/** Dos perillas: gruesa para acercarse y fina para clavar la frecuencia de oído */
export const DIAL = { min: 30, max: 50, coarse: 0.1, fine: 0.001, fineRange: 0.15 };

export const CASSETTE_PIECES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;

/**
 * Tramo de onda (4 ms): muestras reales de Brillo entre -1 y 1. No lleva audio. La última muestra de un tramo
 * es exactamente la primera del siguiente.
 */
export interface WavePiece {
  points: number[];
}

export const CAPSULE_HOURS = ["19:22", "22:47", "20:14", "21:42"] as const;

/** Sin decir de dónde sale cada pregunta: canciones, libro y adelanto van mezclados */
export const TRIVIA: { question: string; options: string[] }[] = [
  {
    question: "¿Qué edad sigue pensando que tiene, aunque pasen los años?",
    options: ["14", "16", "18", "20"],
  },
  {
    question: "¿Qué frase en inglés se repite en las tres canciones?",
    options: ["Give me mercy", "Fighting for the light", "Save me now", "Would you notice"],
  },
  {
    question: "¿Qué muere en la tercera parte?",
    options: ["La idea del soñar", "La idea del amor", "La idea del arte", "La idea del recuerdo"],
  },
  {
    question: "No la extraña a ella. ¿Qué extraña que no fuera inhóspita?",
    options: ["La casa", "La ciudad", "La estación", "La noche"],
  },
  {
    question: "Siempre fue fan de las explosiones. ¿Qué tuvo que hacer para entenderlas?",
    options: ["Verlas de cerca", "Convertirse en una", "Sobrevivir a una", "Olvidarlas"],
  },
  {
    question: "¿Cuántos días pasó Gregorio en el desierto?",
    options: ["Dos", "Diez", "Veinte", "Treinta"],
  },
];
