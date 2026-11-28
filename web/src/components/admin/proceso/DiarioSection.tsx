import { DiaryList } from "@/components/admin/diario/DiaryList";
import styles from "@/components/admin/obras/Obras.module.css";

/** Bloque del diario del proceso. */
export function DiarioSection() {
  return (
    <section className={styles.block} aria-labelledby="diario-title">
      <h2 className={styles.blockTitle} id="diario-title">
        Diario
      </h2>
      <p className={styles.meta}>Entradas del proceso, con fecha, texto e imágenes. Aparecen en Proceso.</p>
      <DiaryList />
    </section>
  );
}
