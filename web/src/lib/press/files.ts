export type KitLang = "es" | "en";

/** Archivos del kit de prensa que se generan con el contenido del sitio (los sirve `/prensa/[archivo]`) */
export const KIT_FILES: Record<KitLang, string> = {
  es: "supernoba-kit-de-prensa.pdf",
  en: "supernoba-press-kit.pdf",
};

export function kitLang(file: string): KitLang | undefined {
  return (Object.keys(KIT_FILES) as KitLang[]).find((lang) => KIT_FILES[lang] === file);
}
