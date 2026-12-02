/**
 * Cifra las canciones locales del sitio (el repo es público). Uso, desde web/:
 *   node --env-file=.env.local scripts/cifrar-audios.mjs
 * Lee materiales/audio/*.mp3 (fuera de git) y escribe private/audio/<nombre>.bin.
 * Formato: 12 bytes de IV + 16 de etiqueta + datos, AES-256-GCM; llave = SHA-256("pistas:" + FRECUENCIAS_SECRET).
 *
 * Canción local nueva: copiar el MP3 a materiales/audio/<nombre>.mp3, correr este script, commitear el .bin
 * y poner `audioUrl: "/audio/<nombre>.mp3"` en la canción (en el código o en Firestore). Esa ruta ya no existe
 * como archivo público: el servidor solo la usa para saber qué .bin descifrar.
 * Las canciones subidas desde el admin (Cloudinary) funcionan sin correr nada.
 */
import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const secret = process.env.FRECUENCIAS_SECRET;
if (!secret) throw new Error("Falta FRECUENCIAS_SECRET");
const key = createHash("sha256").update(`pistas:${secret}`).digest();

mkdirSync("private/audio", { recursive: true });
for (const file of readdirSync("materiales/audio").filter((f) => f.endsWith(".mp3"))) {
  const name = file.slice(0, -4);
  const data = readFileSync(`materiales/audio/${file}`);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(data), cipher.final()]);
  writeFileSync(`private/audio/${name}.bin`, Buffer.concat([iv, cipher.getAuthTag(), body]));
  console.log(name, data.length);
}
