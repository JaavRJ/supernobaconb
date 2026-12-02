import { withBasePath } from "@/lib/base-path";
import {
  AUDIO_API,
  CHUNK_IV_BYTES,
  type AudioSource,
  type TicketResponse,
} from "./contract";

/**
 * Cliente del audio protegido: el <audio> nunca recibe la URL de un MP3, solo un blob: de MediaSource
 * que se llena con trozos cifrados que se bajan y descifran aquí (ver contract.ts).
 */

const MIME = "audio/mpeg";

/** Reintentos si el SourceBuffer está lleno, y espera entre ellos */
const QUOTA_RETRIES = 120;
const QUOTA_WAIT_MS = 1000;

export interface AttachOptions {
  signal?: AbortSignal;
  /** Solo para el respaldo sin MSE: reproduce en cuanto el audio esté armado */
  autoplay?: boolean;
  /** Se llama una vez si algo falla (permiso, red, descifrado, formato). No se llama tras la limpieza. */
  onError?: (error: Error) => void;
}

type MediaSourceCtor = typeof MediaSource;

/** MediaSource estándar o, solo en iOS Safari, ManagedMediaSource */
function getMediaSourceCtor(): { Ctor: MediaSourceCtor; managed: boolean } | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { MediaSource?: MediaSourceCtor; ManagedMediaSource?: MediaSourceCtor };
  if (w.MediaSource?.isTypeSupported?.(MIME)) return { Ctor: w.MediaSource, managed: false };
  if (w.ManagedMediaSource?.isTypeSupported?.(MIME)) return { Ctor: w.ManagedMediaSource, managed: true };
  return null;
}

class ExpiredError extends Error {}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function base64urlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const b64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

interface Session {
  ticket: string;
  key: CryptoKey;
  chunks: number;
  duration: number | null;
}

async function openSession(source: AudioSource, signal: AbortSignal): Promise<Session> {
  const res = await fetch(withBasePath(AUDIO_API.ticket), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(source),
    credentials: "same-origin",
    cache: "no-store",
    signal,
  });
  if (!res.ok) throw new Error(`Permiso de audio rechazado (${res.status})`);
  const data = (await res.json()) as TicketResponse;
  const key = await crypto.subtle.importKey("raw", base64urlToBytes(data.key), "AES-GCM", false, ["decrypt"]);
  return { ticket: data.ticket, key, chunks: data.chunks, duration: data.duration };
}

/** Baja y descifra un trozo. Si el permiso caducó, lanza ExpiredError para que el llamador pida otro. */
async function fetchChunk(session: Session, index: number, signal: AbortSignal): Promise<ArrayBuffer> {
  const res = await fetch(withBasePath(AUDIO_API.chunk(session.ticket, index)), {
    credentials: "same-origin",
    cache: "no-store",
    signal,
  });
  if (res.status === 403) {
    const body = (await res.json().catch(() => null)) as { expired?: boolean } | null;
    if (body?.expired) throw new ExpiredError();
  }
  if (!res.ok) throw new Error(`Trozo de audio no disponible (${res.status})`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  const iv = bytes.slice(0, CHUNK_IV_BYTES);
  return crypto.subtle.decrypt({ name: "AES-GCM", iv }, session.key, bytes.slice(CHUNK_IV_BYTES));
}

/** Gestor de trozos: renueva el permiso una vez por trozo si caduca */
function makeChunkReader(source: AudioSource, initial: Session, signal: AbortSignal) {
  let session = initial;
  return async (index: number): Promise<ArrayBuffer> => {
    try {
      return await fetchChunk(session, index, signal);
    } catch (e) {
      if (!(e instanceof ExpiredError)) throw e;
      session = await openSession(source, signal);
      return fetchChunk(session, index, signal);
    }
  };
}

function appendBuffer(sb: SourceBuffer, data: ArrayBuffer): Promise<void> {
  return new Promise((resolve, reject) => {
    const done = () => {
      sb.removeEventListener("updateend", done);
      sb.removeEventListener("error", fail);
      resolve();
    };
    const fail = () => {
      sb.removeEventListener("updateend", done);
      sb.removeEventListener("error", fail);
      reject(new Error("No se pudo añadir el audio al reproductor"));
    };
    sb.addEventListener("updateend", done);
    sb.addEventListener("error", fail);
    try {
      sb.appendBuffer(data);
    } catch (e) {
      sb.removeEventListener("updateend", done);
      sb.removeEventListener("error", fail);
      reject(e);
    }
  });
}

async function appendWithRetry(sb: SourceBuffer, data: ArrayBuffer, signal: AbortSignal): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    if (sb.updating) await new Promise((r) => sb.addEventListener("updateend", r, { once: true }));
    try {
      return await appendBuffer(sb, data);
    } catch (e) {
      const full = e instanceof DOMException && e.name === "QuotaExceededError";
      if (!full || attempt >= QUOTA_RETRIES || signal.aborted) throw e;
      await sleep(QUOTA_WAIT_MS);
    }
  }
}

/**
 * Conecta `audio` a la fuente protegida. Devuelve la limpieza: aborta descargas, revoca el blob: y suelta
 * el MediaSource. No toca `audio.src` al limpiar; el llamador asigna el siguiente o lo deja vacío.
 */
export function attachProtectedAudio(audio: HTMLAudioElement, source: AudioSource, opts: AttachOptions = {}): () => void {
  const controller = new AbortController();
  const { signal } = controller;
  opts.signal?.addEventListener("abort", () => controller.abort(), { once: true });

  let objectUrl: string | null = null;
  let mediaSource: MediaSource | null = null;

  const fail = (e: unknown) => {
    if (signal.aborted) return;
    opts.onError?.(e instanceof Error ? e : new Error("Error de audio protegido"));
  };

  const setUrl = (url: string) => {
    objectUrl = url;
    audio.src = url;
  };

  /** Respaldo menos protegido (sin MSE con audio/mpeg): el MP3 completo queda en un Blob en memoria */
  async function playWithBlob() {
    const session = await openSession(source, signal);
    const read = makeChunkReader(source, session, signal);
    const parts: ArrayBuffer[] = [];
    for (let i = 0; i < session.chunks; i++) parts.push(await read(i));
    if (signal.aborted) return;
    const wasPlaying = !audio.paused;
    setUrl(URL.createObjectURL(new Blob(parts, { type: MIME })));
    // Si ya se había pedido reproducir sin fuente, se retoma ahora que la hay
    if (opts.autoplay || wasPlaying) audio.play().catch(() => {});
  }

  /**
   * El blob: se asigna al <audio> en el mismo turno en que se llama (dentro del gesto del usuario), antes de
   * pedir el permiso: iOS Safari bloquea `play()` si la fuente llega después de una espera de red.
   */
  async function playWithMediaSource(Ctor: MediaSourceCtor) {
    const ms = new Ctor();
    mediaSource = ms;
    const opened = new Promise<void>((resolve) => ms.addEventListener("sourceopen", () => resolve(), { once: true }));
    setUrl(URL.createObjectURL(ms));
    const [session] = await Promise.all([openSession(source, signal), opened]);
    if (signal.aborted) return;

    const sb = ms.addSourceBuffer(MIME);
    sb.mode = "sequence";
    if (session.duration && Number.isFinite(session.duration)) ms.duration = session.duration;

    const read = makeChunkReader(source, session, signal);
    let pending: Promise<ArrayBuffer> = read(0);
    for (let i = 0; i < session.chunks; i++) {
      const data = await pending;
      if (signal.aborted) return;
      // Adelanta el siguiente trozo mientras se añade este
      if (i + 1 < session.chunks) {
        pending = read(i + 1);
        pending.catch(() => {});
      }
      await appendWithRetry(sb, data, signal);
      if (signal.aborted) return;
    }
    if (ms.readyState === "open") ms.endOfStream();
  }

  const mse = getMediaSourceCtor();
  // ManagedMediaSource (iOS) no abre si la reproducción remota (AirPlay) sigue permitida al asignar la fuente
  if (mse?.managed) audio.disableRemotePlayback = true;
  (mse ? playWithMediaSource(mse.Ctor) : playWithBlob()).catch(fail);

  return () => {
    controller.abort();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = null;
    if (mediaSource?.readyState === "open") {
      try {
        mediaSource.endOfStream();
      } catch {
        // Ya estaba cerrado
      }
    }
    mediaSource = null;
  };
}
