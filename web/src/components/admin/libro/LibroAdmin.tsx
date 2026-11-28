"use client";

import { useEffect, useState } from "react";
import { AdminPage } from "@/components/admin/AdminPage";
import { BDUEM_ID } from "@/lib/book/paths";
import { readWorkParts, type BookPartMeta } from "./data";
import { NotesTab } from "./NotesTab";
import { PartsTab } from "./PartsTab";
import { TextTab } from "./TextTab";
import styles from "./Libro.module.css";

const TABS = [
  { id: "partes", label: "Partes" },
  { id: "texto", label: "Texto" },
  { id: "notas", label: "Notas del autor" },
] as const;

type TabId = (typeof TABS)[number]["id"];

type PartsState = { status: "loading" } | { status: "error" } | { status: "missing" } | { status: "ready"; parts: BookPartMeta[] };

/** Admin de BDUEM: partes (fechas y subtítulos), texto de cada parte y notas del autor. */
export function LibroAdmin() {
  return (
    <AdminPage title="Libro" description="Fechas y subtítulos de las partes, el texto de cada una y las notas del autor.">
      <LibroTabs bookId={BDUEM_ID} />
    </AdminPage>
  );
}

/**
 * Las pestañas Partes, Texto y Notas de un libro, sin el marco de página (para usarlas dentro de Literatura).
 * Las partes se leen una vez aquí y las tres pestañas comparten la lista.
 */
export function LibroTabs({ bookId }: { bookId: string }) {
  const [tab, setTab] = useState<TabId>("partes");
  const [state, setState] = useState<PartsState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    readWorkParts(bookId)
      .then((loaded) => {
        if (cancelled) return;
        setState(loaded === null ? { status: "missing" } : { status: "ready", parts: loaded });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [bookId]);

  if (state.status === "loading") return <p className={styles.note}>Cargando…</p>;
  if (state.status === "error") return <p className={styles.alert}>No se pudieron leer las partes. Revisa tu conexión y tus permisos.</p>;
  if (state.status === "missing") {
    return <p className={styles.alert}>Primero importa el contenido (Importar): todavía no existe la obra del libro en Firestore.</p>;
  }
  const { parts } = state;
  const setParts = (next: BookPartMeta[]) => setState({ status: "ready", parts: next });

  return (
    <>
      <div className={styles.tabs} role="tablist" aria-label="Secciones del libro">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`libro-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`libro-panel-${t.id}`}
            className={`${styles.tab} ${tab === t.id ? styles.tabActive : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {/* Las tres siguen montadas para no perder lo escrito al cambiar de pestaña */}
      <div role="tabpanel" id="libro-panel-partes" aria-labelledby="libro-tab-partes" hidden={tab !== "partes"}>
        <PartsTab bookId={bookId} parts={parts} onSaved={setParts} />
      </div>
      <div role="tabpanel" id="libro-panel-texto" aria-labelledby="libro-tab-texto" hidden={tab !== "texto"}>
        <TextTab bookId={bookId} parts={parts} />
      </div>
      <div role="tabpanel" id="libro-panel-notas" aria-labelledby="libro-tab-notas" hidden={tab !== "notas"}>
        <NotesTab bookId={bookId} parts={parts} />
      </div>
    </>
  );
}
