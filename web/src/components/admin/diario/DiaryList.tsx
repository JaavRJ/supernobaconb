"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/admin/Button";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { useAdminCollection } from "@/lib/admin/useAdminCollection";
import type { Work } from "@/types/content";
import { DiaryForm } from "./DiaryForm";
import { formatDate, type DiaryDoc } from "./helpers";
import styles from "./Diario.module.css";

/** Lista del diario del proceso (más nuevas primero) con crear, editar y borrar. */
export function DiaryList() {
  const diary = useAdminCollection<DiaryDoc>("diary");
  const works = useAdminCollection<Pick<Work, "title" | "type">>("works");
  /** `null` = nada abierto; `""` = entrada nueva; si no, id de la que se edita */
  const [editing, setEditing] = useState<string | null>(null);

  const sorted = useMemo(
    () => [...diary.items].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "") || a.id.localeCompare(b.id)),
    [diary.items],
  );
  const worksSorted = useMemo(() => [...works.items].sort((a, b) => a.title.localeCompare(b.title)), [works.items]);

  const loading = diary.loading || works.loading;
  const error = diary.error ?? works.error;
  const ready = !loading && !error;

  const form = (entry: (typeof sorted)[number] | null) => (
    <DiaryForm
      key={entry?.id ?? "nueva"}
      entry={entry}
      entries={diary.items}
      works={worksSorted}
      onSave={diary.save}
      onCancel={() => setEditing(null)}
    />
  );

  return (
    <div className={styles.stack}>
      <div className={styles.row}>
        <Button disabled={!ready || editing !== null} onClick={() => setEditing("")}>
          Nueva entrada
        </Button>
      </div>
      {loading ? <p className={styles.note}>Cargando…</p> : null}
      {error ? <p className={styles.alert}>{error}</p> : null}
      {ready && works.items.length === 0 ? (
        <p className={styles.alert}>
          Todavía no hay obras en Firestore, así que no se puede ligar una entrada a una obra. Importa el contenido primero (
          <Link href="/admin/importar">Importar</Link>).
        </p>
      ) : null}
      {ready && sorted.length === 0 && editing === null ? (
        <p className={styles.note}>El diario está vacío. Crea la primera entrada.</p>
      ) : null}

      {editing === "" ? form(null) : null}

      <ul className={styles.items}>
        {sorted.map((entry) =>
          editing === entry.id ? (
            <li key={entry.id}>{form(entry)}</li>
          ) : (
            <li key={entry.id} className={styles.item}>
              <div className={styles.itemInfo}>
                <span className={styles.itemTitle}>{entry.title}</span>
                <span className={styles.meta}>
                  {entry.date ? formatDate(entry.date) : "sin fecha"} · {entry.images?.length ?? 0}{" "}
                  {entry.images?.length === 1 ? "imagen" : "imágenes"} · id: {entry.id}
                </span>
                <Link href={`/proceso/${entry.id}`} className={styles.link} target="_blank" rel="noopener">
                  Ver en el sitio
                </Link>
              </div>
              <div className={styles.row}>
                <Button variant="quiet" small disabled={editing !== null} onClick={() => setEditing(entry.id)}>
                  Editar
                </Button>
                <ConfirmButton
                  small
                  disabled={editing !== null}
                  question="¿Borrar esta entrada?"
                  onConfirm={() => diary.remove(entry.id).catch(() => undefined)}
                />
              </div>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
