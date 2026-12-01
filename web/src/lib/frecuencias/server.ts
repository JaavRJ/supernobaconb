/**
 * Lado servidor de /frecuencias: llaves, cookie de progreso firmada, reglas de apertura,
 * respuestas correctas y audios cifrados. Solo lo importan las rutas de /api/frecuencias.
 * (`server-only` no está instalado; el archivo no se importa desde componentes cliente.)
 */
import { createDecipheriv, createHash, createHmac, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { BASE_PATH } from "@/lib/base-path";
import {
  CAPSULE_HOURS,
  CASSETTE_PIECES,
  STATION_IDS,
  type Answers,
  type ChallengeKind,
  type Heat,
  type RadioState,
  type StationId,
  type StationState,
} from "./contract";

const COOKIE_NAME = "frecuencias";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
export const MAX_BODY_BYTES = 2048;

/** Secreto en .env.local; sin él todo responde 503 */
function secret(): string | null {
  const value = process.env.FRECUENCIAS_SECRET;
  return value ? value : null;
}

/** Llave de 32 bytes por propósito, para que una no sirva como otra */
function key(purpose: "audio" | "cookie" | "piezas"): Buffer | null {
  const s = secret();
  return s ? createHash("sha256").update(`${purpose}:${s}`).digest() : null;
}

export const isConfigured = () => secret() !== null;

/* ---------- Progreso (cookie firmada) ---------- */

function sign(ids: string): string | null {
  const k = key("cookie");
  return k ? createHmac("sha256", k).update(ids).digest("hex") : null;
}

function isStationId(value: string): value is StationId {
  return (STATION_IDS as readonly string[]).includes(value);
}

/** Señales abiertas según la cookie; si falta o fue alterada, ninguna */
export function readProgress(request: Request): Set<StationId> {
  const empty = new Set<StationId>();
  const header = request.headers.get("cookie");
  if (!header) return empty;
  const raw = header
    .split(";")
    .map((p) => p.trim())
    .find((p) => p.startsWith(`${COOKIE_NAME}=`))
    ?.slice(COOKIE_NAME.length + 1);
  if (!raw) return empty;
  const dot = raw.lastIndexOf(".");
  if (dot < 0) return empty;
  const ids = raw.slice(0, dot);
  const expected = sign(ids);
  if (!expected) return empty;
  const given = Buffer.from(raw.slice(dot + 1));
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) return empty;
  return new Set(ids.split("+").filter(isStationId));
}

export function progressCookie(opened: Set<StationId>): string {
  const ids = STATION_IDS.filter((id) => opened.has(id)).join("+");
  const parts = [
    `${COOKIE_NAME}=${ids}.${sign(ids)}`,
    `Path=${BASE_PATH}`,
    `Max-Age=${COOKIE_MAX_AGE}`,
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (process.env.NODE_ENV === "production") parts.push("Secure");
  return parts.join("; ");
}

/* ---------- Reglas de apertura y estado ---------- */

/** 1 siempre; 2, 3 y 4 al abrir la 1; la 5 al abrir las otras cuatro */
export function isAvailable(id: StationId, opened: Set<StationId>): boolean {
  if (id === "senal-1") return true;
  if (id === "senal-5") return STATION_IDS.slice(0, 4).every((s) => opened.has(s));
  return opened.has("senal-1");
}

const REVEAL: Record<StationId, { title: string; note: string }> = {
  "senal-1": { title: "Personaje", note: "fragmento" },
  "senal-2": { title: "08_05_26", note: "fragmento" },
  "senal-3": { title: "Para Racca", note: "fragmento" },
  "senal-4": { title: "Para Lucas G.", note: "fragmento" },
  "senal-5": { title: "Brillo", note: "completa" },
};

export function buildState(opened: Set<StationId>): RadioState {
  const stations: StationState[] = STATION_IDS.map((id) => {
    const open = opened.has(id);
    return {
      id,
      status: open ? "abierta" : isAvailable(id, opened) ? "disponible" : "bloqueada",
      title: open ? REVEAL[id].title : null,
      note: open ? REVEAL[id].note : null,
    };
  });
  return { stations };
}

/* ---------- Casete: letras ↔ archivos ---------- */

/**
 * order[i] = archivo pieza-N que lleva la letra i. Sale de ordenar los archivos por HMAC con la llave
 * "piezas:"; si cayera en el orden natural o su inverso se vuelve a intentar con otra sal.
 */
function pieceOrder(): number[] | null {
  const k = key("piezas");
  if (!k) return null;
  for (let salt = 0; salt < 1000; salt++) {
    const order = CASSETTE_PIECES.map((_, n) => n)
      .map((n) => ({ n, h: createHmac("sha256", k).update(`${salt}:pieza-${n}`).digest("hex") }))
      .sort((a, b) => (a.h < b.h ? -1 : 1))
      .map((e) => e.n);
    const identity = order.every((n, i) => n === i);
    const reversed = order.every((n, i) => n === CASSETTE_PIECES.length - 1 - i);
    if (!identity && !reversed) return order;
  }
  return null;
}

/** Archivo de una letra a–h, o null */
export function pieceFile(letter: string): number | null {
  const index = (CASSETTE_PIECES as readonly string[]).indexOf(letter);
  const order = pieceOrder();
  return index < 0 || !order ? null : order[index];
}

/** Letras en el orden correcto: las de pieza-0, pieza-1, … */
function cassetteSolution(): string[] | null {
  const order = pieceOrder();
  if (!order) return null;
  return CASSETTE_PIECES.map((_, file) => CASSETTE_PIECES[order.indexOf(file)]);
}

/* ---------- Respuestas ---------- */

export type Verdict = { ok: boolean; heat?: { day: Heat; month: Heat; year: Heat }; correct?: number };

const TRIVIA_ANSWERS = [1, 3, 0, 2, 1, 2];
const CAPSULE_ANSWERS = ["22:47", "21:42", "19:22", "20:14"];

function heat(distance: number, hot: number, warm: number): Heat {
  if (distance === 0) return "exacto";
  if (distance <= hot) return "caliente";
  if (distance <= warm) return "tibio";
  return "frio";
}

const matches = (given: string[], wanted: string[]) => given.filter((v, i) => v === wanted[i]).length;

/** null si la solución no se puede calcular (falta el secreto) */
export function check<K extends ChallengeKind>(kind: K, answer: Answers[K]): Verdict | null {
  switch (kind) {
    case "dial": {
      const { frequency } = answer as Answers["dial"];
      return { ok: Math.abs(frequency - 40.637) <= 0.004 + 1e-9 };
    }
    case "fecha": {
      const a = answer as Answers["fecha"];
      const day = heat(Math.abs(a.day - 8), 2, 6);
      const month = heat(Math.abs(a.month - 5), 1, 3);
      const year = heat(Math.abs(a.year - 2026), 1, 3);
      const ok = day === "exacto" && month === "exacto" && year === "exacto";
      return ok ? { ok } : { ok, heat: { day, month, year } };
    }
    case "trivia": {
      // Sin decir cuántas van bien: no se saca al tanteo
      return { ok: (answer as Answers["trivia"]).choices.every((c, i) => c === TRIVIA_ANSWERS[i]) };
    }
    case "capsulas": {
      const correct = matches((answer as Answers["capsulas"]).order, CAPSULE_ANSWERS);
      return correct === CAPSULE_ANSWERS.length ? { ok: true } : { ok: false, correct };
    }
    case "casete": {
      const solution = cassetteSolution();
      if (!solution) return null;
      const correct = matches((answer as Answers["casete"]).order, solution);
      return correct === solution.length ? { ok: true } : { ok: false, correct };
    }
  }
}

/* ---------- Validación del cuerpo ---------- */

const isPlain = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

function isPermutation(v: unknown, items: readonly string[]): v is string[] {
  return (
    Array.isArray(v) &&
    v.length === items.length &&
    v.every((x) => typeof x === "string") &&
    new Set(v).size === items.length &&
    items.every((x) => v.includes(x))
  );
}

/** Cuerpo ya tipado, o null si algo no cuadra */
export function parseAttempt(body: unknown): { kind: ChallengeKind; answer: Answers[ChallengeKind] } | null {
  if (!isPlain(body) || typeof body.challenge !== "string" || !isPlain(body.answer)) return null;
  const a = body.answer;
  switch (body.challenge) {
    case "dial":
      return typeof a.frequency === "number" && Number.isFinite(a.frequency) && a.frequency >= 0 && a.frequency <= 200
        ? { kind: "dial", answer: { frequency: a.frequency } }
        : null;
    case "fecha":
      return isInt(a.day, 1, 31) && isInt(a.month, 1, 12) && isInt(a.year, 1900, 2100)
        ? { kind: "fecha", answer: { day: a.day, month: a.month, year: a.year } }
        : null;
    case "trivia":
      return Array.isArray(a.choices) &&
        a.choices.length === TRIVIA_ANSWERS.length &&
        a.choices.every((c) => isInt(c, 0, 3))
        ? { kind: "trivia", answer: { choices: a.choices as number[] } }
        : null;
    case "capsulas":
      return isPermutation(a.order, CAPSULE_HOURS) ? { kind: "capsulas", answer: { order: a.order } } : null;
    case "casete":
      return isPermutation(a.order, CASSETTE_PIECES) ? { kind: "casete", answer: { order: a.order } } : null;
    default:
      return null;
  }
}

/* ---------- Audios cifrados ---------- */

const cache = new Map<string, Buffer>();

/** Descifra `private/frecuencias/<name>.bin` (nombre de lista fija) a memoria; null si no se puede */
export async function loadAudio(name: `senal-${number}` | `pieza-${number}`): Promise<Buffer | null> {
  const cached = cache.get(name);
  if (cached) return cached;
  const k = key("audio");
  if (!k) return null;
  try {
    const file = await readFile(path.join(process.cwd(), "private", "frecuencias", `${name}.bin`));
    const decipher = createDecipheriv("aes-256-gcm", k, file.subarray(0, 12));
    decipher.setAuthTag(file.subarray(12, 28));
    const data = Buffer.concat([decipher.update(file.subarray(28)), decipher.final()]);
    cache.set(name, data);
    return data;
  } catch {
    return null;
  }
}

/** Cabeceras comunes de las respuestas JSON */
export function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

/** Responde el MP3 completo o un solo rango (206); rango inválido → 416 */
export function audioResponse(request: Request, data: Buffer): Response {
  const base = {
    "Content-Type": "audio/mpeg",
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex",
    Vary: "Cookie",
  };
  const size = data.length;
  const header = request.headers.get("range");
  if (!header) return new Response(new Uint8Array(data), { headers: { ...base, "Content-Length": String(size) } });

  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  let start = NaN;
  let end = NaN;
  if (m && (m[1] || m[2])) {
    if (!m[1]) {
      const suffix = Number(m[2]);
      start = Math.max(size - suffix, 0);
      end = size - 1;
    } else {
      start = Number(m[1]);
      end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    }
  }
  if (!Number.isFinite(start) || start >= size || end < start || (m && !m[1] && Number(m[2]) === 0)) {
    return new Response(null, { status: 416, headers: { ...base, "Content-Range": `bytes */${size}` } });
  }
  return new Response(new Uint8Array(data.subarray(start, end + 1)), {
    status: 206,
    headers: {
      ...base,
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Content-Length": String(end - start + 1),
    },
  });
}
