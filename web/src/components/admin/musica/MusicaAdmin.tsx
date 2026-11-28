"use client";

import { DisciplineWorks } from "@/components/admin/obras/DisciplineWorks";
import { MUSIC_TYPES } from "@/components/admin/obras/obras";
import { ObraTracks } from "./ObraTracks";

/** Admin de Música: sencillos, EP y álbumes con sus canciones y videos en la misma pantalla. */
export function MusicaAdmin() {
  return (
    <DisciplineWorks
      title="Música"
      description="Sencillos, EP y álbumes de Supernoba: los datos de la obra, sus canciones (audio, letra, créditos) y sus videos."
      newLabel="Nueva obra musical"
      emptyText="Todavía no hay obras musicales. Crea la primera con «Nueva obra musical» o importa el contenido (Importar)."
      types={MUSIC_TYPES}
      constellation="supernoba"
      below={(work) => <ObraTracks work={work} />}
    />
  );
}
