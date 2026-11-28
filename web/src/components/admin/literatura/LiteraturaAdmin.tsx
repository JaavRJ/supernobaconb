"use client";

import { LibroTabs } from "@/components/admin/libro/LibroAdmin";
import { DisciplineWorks } from "@/components/admin/obras/DisciplineWorks";
import { BOOK_TYPES } from "@/components/admin/obras/obras";
import styles from "@/components/admin/obras/Obras.module.css";
import { EscritosSection } from "./EscritosSection";

/** Admin de Literatura: libros (con partes, texto y notas) y, aparte, los escritos sueltos. */
export function LiteraturaAdmin() {
  return (
    <DisciplineWorks
      title="Literatura"
      description="Libros de noba: los datos del libro y, debajo, sus partes, su texto y las notas del autor. También los escritos sueltos."
      newLabel="Nuevo libro"
      emptyText="Todavía no hay libros. Crea el primero con «Nuevo libro» o importa el contenido (Importar)."
      types={BOOK_TYPES}
      constellation="noba"
      below={(work) => (
        <section className={styles.block} aria-label="Partes, texto y notas">
          <h2 className={styles.blockTitle}>Partes, texto y notas</h2>
          <LibroTabs key={work.id} bookId={work.id} />
        </section>
      )}
      footer={<EscritosSection />}
    />
  );
}
