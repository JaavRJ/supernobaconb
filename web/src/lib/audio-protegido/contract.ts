/**
 * Contrato del audio protegido: lo comparten el servidor (rutas de /api/audio) y el reproductor del cliente.
 * Aquí no van llaves ni rutas de archivos.
 *
 * Ningún MP3 llega entero ni con dirección pública al navegador:
 * 1. El cliente pide un permiso (POST de `AUDIO_API.ticket`) para una fuente.
 * 2. El servidor responde con el permiso, que caduca en `TICKET_TTL_SEC`, una llave de un solo uso y cuántos trozos hay.
 * 3. El cliente baja cada trozo (GET de `AUDIO_API.chunk`), lo descifra con la llave y lo va armando en un MediaSource.
 */

/** Pista del reproductor (por id de canción) o señal abierta de /frecuencias (por id de señal) */
export type AudioSource = { kind: "pista"; id: string } | { kind: "senal"; id: string };

/**
 * En los datos que recibe el navegador, `Track.audioUrl` ya no es una URL sino este marcador: `pista:<trackId>`.
 * La URL real (archivo cifrado o Cloudinary) solo la conoce el servidor.
 */
export const TRACK_MARKER_PREFIX = "pista:";

export const toTrackMarker = (trackId: string) => `${TRACK_MARKER_PREFIX}${trackId}`;

/** Fuente a partir de un marcador `pista:<id>` o `senal:<id>`; null si no es uno */
export function parseAudioSource(value: string | undefined): AudioSource | null {
  const m = value ? /^(pista|senal):([\w-]{1,80})$/.exec(value) : null;
  return m ? { kind: m[1] as AudioSource["kind"], id: m[2] } : null;
}

/** Bytes de MP3 por trozo, antes de cifrar */
export const CHUNK_BYTES = 256 * 1024;

/** Vida del permiso; al caducar, el cliente pide otro y sigue desde el trozo donde iba */
export const TICKET_TTL_SEC = 10 * 60;

/** Cuerpo de POST /api/audio/ticket */
export type TicketRequest = AudioSource;

/** Respuesta 200 de POST /api/audio/ticket. Los errores 4xx/5xx traen { error: string }. */
export interface TicketResponse {
  /** Opaco para el cliente; va en la URL de cada trozo */
  ticket: string;
  /** Llave AES-256-GCM en base64url (32 bytes), solo para este permiso */
  key: string;
  /** Total de trozos: índices 0 … chunks-1 */
  chunks: number;
  /** Tamaño del MP3 completo en bytes */
  size: number;
  /** Segundos, si el servidor los conoce; si no, null */
  duration: number | null;
  mime: "audio/mpeg";
}

/**
 * Cuerpo de cada trozo (application/octet-stream): 12 bytes de IV + texto cifrado + etiqueta de 16 bytes,
 * es decir, IV seguido de lo que devuelve WebCrypto `encrypt({ name: "AES-GCM", iv }, key, datos)`.
 * El permiso caducado o inválido responde 403 con { error, expired?: true }.
 */
export const CHUNK_IV_BYTES = 12;

/** Rutas sin basePath: en el cliente pasan por withBasePath */
export const AUDIO_API = {
  ticket: "/api/audio/ticket",
  chunk: (ticket: string, index: number) => `/api/audio/trozo/${encodeURIComponent(ticket)}/${index}`,
} as const;
