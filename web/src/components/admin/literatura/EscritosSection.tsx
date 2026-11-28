import { WritingsList } from "@/components/admin/diario/WritingsList";
import styles from "@/components/admin/obras/Obras.module.css";

/** Bloque de escritos sueltos (letras, poemas, textos) de Literatura. */
export function EscritosSection() {
  return (
    <section className={styles.block} aria-labelledby="escritos-title">
      <h2 className={styles.blockTitle} id="escritos-title">
        Escritos
      </h2>
      <p className={styles.meta}>Letras, poemas y textos sueltos. Aparecen en Libros y en su propia página.</p>
      <WritingsList />
    </section>
  );
}
