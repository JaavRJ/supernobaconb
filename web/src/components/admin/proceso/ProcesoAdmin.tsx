"use client";

import { DisciplineWorks } from "@/components/admin/obras/DisciplineWorks";
import { PROCESS_TYPES } from "@/components/admin/obras/obras";
import { DiarioSection } from "./DiarioSection";

/** Admin de Proceso: la web supernobaconb.web y otros proyectos de Jabi, y el diario. */
export function ProcesoAdmin() {
  return (
    <DisciplineWorks
      title="Proceso"
      description="La web supernobaconb.web y otros proyectos de Jabi, y el diario de cómo se hacen."
      newLabel="Nuevo proyecto"
      emptyText="Todavía no hay proyectos. Crea el primero con «Nuevo proyecto» o importa el contenido (Importar)."
      types={PROCESS_TYPES}
      constellation="jabi"
      footer={<DiarioSection />}
    />
  );
}
