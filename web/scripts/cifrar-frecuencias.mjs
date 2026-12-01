/**
 * Cifra los audios de /frecuencias (el repo es público). Uso, desde web/:
 *   node --env-file=.env.local scripts/cifrar-frecuencias.mjs
 * Lee materiales/frecuencias/*.mp3 (fuera de git) y escribe private/frecuencias/*.bin.
 * Formato: 12 bytes de IV + 16 de etiqueta + datos, AES-256-GCM; llave = SHA-256("audio:" + FRECUENCIAS_SECRET).
 */
import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const secret = process.env.FRECUENCIAS_SECRET;
if (!secret) throw new Error("Falta FRECUENCIAS_SECRET");
const key = createHash("sha256").update(`audio:${secret}`).digest();
const from = (name) => readFileSync(`materiales/frecuencias/${name}.mp3`);

function write(name, data) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(data), cipher.final()]);
  writeFileSync(`private/frecuencias/${name}.bin`, Buffer.concat([iv, cipher.getAuthTag(), body]));
  console.log(name, data.length);
}

mkdirSync("private/frecuencias", { recursive: true });
["personaje", "08-05-26", "racca", "lucasg", "brillo"].forEach((name, i) => write(`senal-${i + 1}`, from(name)));

// Tramos de onda del reto del casete (los genera onda-brillo.py): solo puntos, sin audio
const wave = JSON.parse(readFileSync("materiales/frecuencias/onda.json", "utf8"));
wave.forEach((points, n) => write(`pieza-${n}`, Buffer.from(JSON.stringify(points))));
