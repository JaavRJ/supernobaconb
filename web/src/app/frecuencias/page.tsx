import { Spoilers } from "@/components/spoilers/Spoilers";
import styles from "./page.module.css";

export const metadata = {
  title: "frecuencias",
  // Contenido oculto: no se lista ni se indexa, y nada del sitio enlaza a él todavía
  robots: { index: false, follow: false },
};

/** Página oculta con los audios adelanto. Falta decidir cómo se llega a ella (ver docs/BRIEF-MAPA-Y-SPOILERS.md) */
export default function SpoilersPage() {
  return (
    <div className={styles.page}>
      <Spoilers />
    </div>
  );
}
