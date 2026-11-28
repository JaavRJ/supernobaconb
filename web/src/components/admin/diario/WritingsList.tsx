"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/admin/Button";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { useAdminCollection } from "@/lib/admin/useAdminCollection";
import type { Thread } from "@/types/content";
import { KIND_LABEL, formatDate, type WorkDoc, type WritingDoc } from "./helpers";
import { WritingForm, type WritingItem, type WritingSave } from "./WritingForm";
import styles from "./Diario.module.css";

/** Lista de escritos sueltos (más nuevos primero) con crear, editar y borrar. Cada escrito son dos documentos con el mismo id: su obra y su texto. */
export function WritingsList() {
  const works = useAdminCollection<WorkDoc>("works");
  const writings = useAdminCollection<WritingDoc>("writings");
  const threads = useAdminCollection<Pick<Thread, "from" | "to">>("threads");
  /** `null` = nada abierto; `""` = escrito nuevo; si no, id del que se edita */
  const [editing, setEditing] = useState<string | null>(null);

  const items = useMemo<WritingItem[]>(
    () =>
      works.items
        .filter((w) => w.type === "escrito")
        .map((work) => ({ id: work.id, work, writing: writings.items.find((x) => x.id === work.id) ?? null }))
        .sort(
          (a, b) =>
            (b.work.releaseDate ?? "").localeCompare(a.work.releaseDate ?? "") || a.id.localeCompare(b.id),
        ),
    [works.items, writings.items],
  );

  const loading = works.loading || writings.loading || threads.loading;
  const error = works.error ?? writings.error ?? threads.error;
  const ready = !loading && !error;

  /** Primero el texto y al final la obra: la estrella solo aparece cuando el escrito está completo */
  const onSave = async ({ id, work, writing }: WritingSave) => {
    await writings.save(id, writing);
    await works.save(id, work);
  };

  /** Primero la obra (desaparece del sitio) y luego el texto */
  const onRemove = async (item: WritingItem) => {
    try {
      await works.remove(item.id);
      if (item.writing) await writings.remove(item.id);
    } catch {
      // useAdminCollection ya avisó del error
    }
  };

  const threadsOf = (id: string) => threads.items.filter((t) => t.from === id || t.to === id).length;

  const form = (item: WritingItem | null) => (
    <WritingForm
      key={item?.id ?? "nuevo"}
      item={item}
      works={works.items}
      writings={writings.items}
      onSave={onSave}
      onCancel={() => setEditing(null)}
    />
  );

  return (
    <div className={styles.stack}>
      <div className={styles.row}>
        <Button disabled={!ready || editing !== null} onClick={() => setEditing("")}>
          Nuevo escrito
        </Button>
      </div>
      {loading ? <p className={styles.note}>Cargando…</p> : null}
      {error ? <p className={styles.alert}>{error}</p> : null}
      {ready && items.length === 0 && editing === null ? (
        <p className={styles.note}>Todavía no hay escritos. Crea el primero.</p>
      ) : null}

      {editing === "" ? form(null) : null}

      <ul className={styles.items}>
        {items.map((item) => {
          if (editing === item.id) return <li key={item.id}>{form(item)}</li>;
          const linked = threadsOf(item.id);
          return (
            <li key={item.id} className={styles.item}>
              <div className={styles.itemInfo}>
                <span className={styles.itemTitle}>{item.work.title}</span>
                <span className={styles.meta}>
                  {item.writing ? KIND_LABEL[item.writing.kind] : "Sin texto"} ·{" "}
                  {item.work.releaseDate ? formatDate(item.work.releaseDate) : "sin fecha"}
                  {item.work.hidden ? " · oculto" : ""} · id: {item.id}
                </span>
                {!item.writing ? (
                  <span className={styles.meta}>Esta obra no tiene texto: edítala para escribirlo.</span>
                ) : null}
                <Link href={`/libros/escritos/${item.id}`} className={styles.link} target="_blank" rel="noopener">
                  Ver en el sitio
                </Link>
              </div>
              <div className={styles.row}>
                <Button variant="quiet" small disabled={editing !== null} onClick={() => setEditing(item.id)}>
                  Editar
                </Button>
                <ConfirmButton
                  small
                  disabled={editing !== null}
                  question={
                    linked > 0
                      ? `Tiene ${linked} ${linked === 1 ? "hilo" : "hilos"} que no se borran con él. ¿Borrar aun así?`
                      : "¿Borrar este escrito?"
                  }
                  onConfirm={() => onRemove(item)}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
