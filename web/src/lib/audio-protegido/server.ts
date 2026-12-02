/**
 * Lado servidor del audio protegido: resuelve la fuente a un MP3 en memoria, sella los permisos sin estado y
 * entrega los trozos cifrados. Solo lo importan las rutas de /api/audio.
 * (`server-only` no está instalado; el archivo no se importa desde componentes cliente.)
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getContent } from "@/lib/content";
import { isConfigured, loadAudio, readProgress } from "@/lib/frecuencias/server";
import { STATION_IDS, type StationId } from "@/lib/frecuencias/contract";
import {
  CHUNK_BYTES,
  CHUNK_IV_BYTES,
  TICKET_TTL_SEC,
  parseAudioSource,
  type AudioSource,
  type TicketResponse,
} from "./contract";

export { isConfigured };

export const MAX_BODY_BYTES = 512;

/** Cabeceras de todas las respuestas */
const BASE_HEADERS = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex", Vary: "Cookie" };

export function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: BASE_HEADERS });
}

export function chunkResponse(data: Buffer) {
  return new Response(new Uint8Array(data), {
    headers: {
      ...BASE_HEADERS,
      "Content-Type": "application/octet-stream",
      "Content-Length": String(data.length),
    },
  });
}

/** Llave de 32 bytes por propósito, derivada del mismo secreto que usa /frecuencias */
function key(purpose: "pistas" | "tickets"): Buffer | null {
  const s = process.env.FRECUENCIAS_SECRET;
  return s ? createHash("sha256").update(`${purpose}:${s}`).digest() : null;
}

/* ---------- Mismo sitio ---------- */

/**
 * Solo peticiones hechas por la propia página: `Sec-Fetch-Site` same-origin y, si el navegador no lo manda,
 * `Origin` o `Referer` del mismo host. En los trozos (`chunk`) además `Sec-Fetch-Dest: empty`, que es el de fetch():
 * abrir la URL en una pestaña o usarla como <audio> no pasa.
 */
export function isSameSite(request: Request, chunk = false): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site !== null) {
    if (site !== "same-origin") return false;
  } else {
    const from = request.headers.get("origin") ?? request.headers.get("referer");
    const host = request.headers.get("host");
    if (!from || !host) return false;
    try {
      if (new URL(from).host !== host) return false;
    } catch {
      return false;
    }
  }
  if (chunk) {
    const dest = request.headers.get("sec-fetch-dest");
    if (dest !== null && dest !== "empty") return false;
  }
  return true;
}

/* ---------- Fuente → MP3 ---------- */

const cache = new Map<string, Buffer>();

const isStationId = (value: string): value is StationId => (STATION_IDS as readonly string[]).includes(value);

/** Descifra `private/audio/<name>.bin` (nombre de lista del contenido) a memoria */
async function loadLocal(name: string): Promise<Buffer | null> {
  const cached = cache.get(`local:${name}`);
  if (cached) return cached;
  const k = key("pistas");
  if (!k || !/^[\w-]+$/.test(name)) return null;
  try {
    const file = await readFile(path.join(process.cwd(), "private", "audio", `${name}.bin`));
    const decipher = createDecipheriv("aes-256-gcm", k, file.subarray(0, 12));
    decipher.setAuthTag(file.subarray(12, 28));
    const data = Buffer.concat([decipher.update(file.subarray(28)), decipher.final()]);
    cache.set(`local:${name}`, data);
    return data;
  } catch {
    return null;
  }
}

/** Descarga un MP3 de Cloudinary (único host permitido) a memoria */
async function loadRemote(url: string): Promise<Buffer | null> {
  const cached = cache.get(url);
  if (cached) return cached;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com") return null;
    const res = await fetch(parsed, { cache: "no-store" });
    if (!res.ok) return null;
    const data = Buffer.from(await res.arrayBuffer());
    cache.set(url, data);
    return data;
  } catch {
    return null;
  }
}

type Resolved = { data: Buffer; duration: number | null };
type Failure = { error: string; status: number };

/** MP3 de una fuente, o el error que corresponde */
async function resolve(source: AudioSource, request: Request): Promise<Resolved | Failure> {
  if (source.kind === "senal") {
    if (!isStationId(source.id)) return { error: "No existe.", status: 404 };
    if (!readProgress(request).has(source.id)) return { error: "Señal cerrada.", status: 403 };
    const data = await loadAudio(source.id);
    return data ? { data, duration: null } : { error: "No disponible.", status: 503 };
  }

  const track = (await getContent()).tracks.find((t) => t.id === source.id);
  const url = track?.audioUrl;
  if (!track || !url) return { error: "No existe.", status: 404 };
  const local = /^\/audio\/([\w-]+)\.mp3$/.exec(url);
  const data = local ? await loadLocal(local[1]) : await loadRemote(url);
  return data ? { data, duration: track.durationSec || null } : { error: "No disponible.", status: 503 };
}

/* ---------- Permisos sellados ---------- */

interface TicketPayload {
  /** Fuente: `pista:<id>` o `senal:<id>` */
  s: string;
  /** Caducidad, ms desde epoch */
  e: number;
  /** Llave de este permiso, base64url */
  k: string;
}

/** AES-256-GCM con la llave "tickets": IV + etiqueta + datos, en base64url */
function seal(payload: TicketPayload): string | null {
  const k = key("tickets");
  if (!k) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", k, iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

/** null si fue alterado; si no, el contenido (la caducidad se revisa aparte) */
function open(ticket: string): TicketPayload | null {
  const k = key("tickets");
  if (!k || ticket.length > 400) return null;
  try {
    const raw = Buffer.from(ticket, "base64url");
    if (raw.length < 29) return null;
    const decipher = createDecipheriv("aes-256-gcm", k, raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const text = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
    const p = JSON.parse(text) as TicketPayload;
    return typeof p.s === "string" && typeof p.e === "number" && typeof p.k === "string" ? p : null;
  } catch {
    return null;
  }
}

/* ---------- Operaciones de las rutas ---------- */

/** Crea el permiso para una fuente ya validada */
export async function issueTicket(source: AudioSource, request: Request): Promise<Response> {
  const found = await resolve(source, request);
  if ("error" in found) return json({ error: found.error }, found.status);
  const fileKey = randomBytes(32).toString("base64url");
  const ticket = seal({ s: `${source.kind}:${source.id}`, e: Date.now() + TICKET_TTL_SEC * 1000, k: fileKey });
  if (!ticket) return json({ error: "No disponible." }, 503);
  const body: TicketResponse = {
    ticket,
    key: fileKey,
    chunks: Math.ceil(found.data.length / CHUNK_BYTES),
    size: found.data.length,
    duration: found.duration,
    mime: "audio/mpeg",
  };
  return json(body);
}

/** Trozo `n` cifrado: IV + texto cifrado + etiqueta */
export async function serveChunk(ticket: string, n: string, request: Request): Promise<Response> {
  const payload = open(ticket);
  if (!payload) return json({ error: "Permiso no válido." }, 403);
  if (payload.e < Date.now()) return json({ error: "Permiso caducado.", expired: true }, 403);
  const source = parseAudioSource(payload.s);
  if (!source) return json({ error: "Permiso no válido." }, 403);

  const found = await resolve(source, request);
  if ("error" in found) return json({ error: found.error }, found.status);

  const index = /^\d{1,6}$/.test(n) ? Number(n) : -1;
  const start = index * CHUNK_BYTES;
  if (index < 0 || start >= found.data.length) return json({ error: "No existe." }, 404);

  const iv = randomBytes(CHUNK_IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(payload.k, "base64url"), iv);
  const body = Buffer.concat([cipher.update(found.data.subarray(start, start + CHUNK_BYTES)), cipher.final()]);
  return chunkResponse(Buffer.concat([iv, body, cipher.getAuthTag()]));
}
