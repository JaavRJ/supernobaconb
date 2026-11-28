/** El texto es una URL https completa */
export function isHttpUrl(text: string): boolean {
  try {
    const u = new URL(text.trim());
    return u.protocol === "https:";
  } catch {
    return false;
  }
}

/** Correo con forma básica de usuario@dominio.ext */
export function isEmail(text: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text.trim());
}
