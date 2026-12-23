"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/admin/Button";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { useAdminCollection, type WithId } from "@/lib/admin/useAdminCollection";
import { getCurrentEra } from "@/content";
import type { Thread } from "@/types/content";
import { KIND_LABEL, formatDate, todayIso, type WorkDoc, type WritingDoc } from "./helpers";
import { WritingForm, type WritingItem, type WritingSave } from "./WritingForm";
import styles from "./Diario.module.css";

/** Un texto sin obra, listo para el formulario: al guardarlo se vuelve a crear su estrella */
function orphanItem(writing: WithId<WritingDoc>): WritingItem {
  return {
    id: writing.id,
    writing,
    work: {
      id: writing.id,
      title: "",
      constellation: "noba",
      type: "escrito",
      era: getCurrentEra()?.id ?? "",
      role: "orbita",
      releaseDate: todayIso(),
      summary: "",
      links: [],
      href: `/libros/escritos/${writing.id}`,
    },
  };
}

/** Primeras palabras del texto, para reconocerlo sin título */
function excerpt(body: unknown): string {
  const text = typeof body === "string" ? body.replace(/\s+/g, " ").trim() : "";
  if (!text) return "Sin texto";
  return text.length > 90 ? `${text.slice(0, 87).trimEnd()}…` : text;
}

/** Lista de escritos sueltos (más nuevos primero) con crear, editar y borrar. Cada escrito son dos documentos con el mismo id: su obra y su texto. */
export function WritingsList() {
  const works = useAdminCollection<WorkDoc>("works");
  const writings = useAdminCollection<WritingDoc>("writings");
  const threads = useAdminCollection<Pick<Thread, "from" | "to">>("threads");
  /** `null` = nada abierto; `""` = escrito nuevo; si no, id del que se edita */
  const [editing, setEditing] = useState<string | null>(null);
  /** Escrito que se está borrando: entre un borrado y otro su texto queda solo un momento y no es un huérfano */
  const [removing, setRemoving] = useState<string | null>(null);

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

  // Textos cuya obra ya no existe (un borrado que quedó a medias)
  const orphans = useMemo(
    () => writings.items.filter((x) => !works.items.some((w) => w.id === x.id)),
    [works.items, writings.items],
  );

  const loading = works.loading || writings.loading || threads.loading;
  const error = works.error ?? writings.error ?? threads.error;
  const ready = !loading && !error;
  // Al crear un escrito su texto se guarda antes que su obra: mientras tanto no se avisa
  const shownOrphans = ready && editing !== "" ? orphans.filter((x) => x.id !== removing) : [];

  /** Primero el texto y al final la obra: la estrella solo aparece cuando el escrito está completo */
  const onSave = async ({ id, work, writing }: WritingSave) => {
    await writings.save(id, writing);
    await works.save(id, work);
  };

  /** Primero la obra (desaparece del sitio) y luego el texto */
  const onRemove = async (item: WritingItem) => {
    setRemoving(item.id);
    try {
      await works.remove(item.id);
      if (item.writing) await writings.remove(item.id);
    } catch {
      // useAdminCollection ya avisó del error
    } finally {
      setRemoving(null);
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

      {shownOrphans.length > 0 ? (
        <section className={styles.stack} aria-label="Textos sin estrella">
          <p className={styles.alert}>
            {shownOrphans.length === 1 ? "Hay un texto que se quedó" : `Hay ${shownOrphans.length} textos que se quedaron`} sin su
            estrella y no {shownOrphans.length === 1 ? "sale" : "salen"} en el sitio. Vuelve a crear su estrella o bórralo.
          </p>
          <ul className={styles.items}>
            {shownOrphans.map((writing) =>
              editing === writing.id ? (
                <li key={writing.id}>{form(orphanItem(writing))}</li>
              ) : (
                <li key={writing.id} className={styles.item}>
                  <div className={styles.itemInfo}>
                    <span className={styles.itemTitle}>{excerpt(writing.body)}</span>
                    <span className={styles.meta}>
                      {KIND_LABEL[writing.kind] ?? "Sin tipo"} · sin estrella · id: {writing.id}
                    </span>
                  </div>
                  <div className={styles.row}>
                    <Button variant="quiet" small disabled={editing !== null} onClick={() => setEditing(writing.id)}>
                      Crear su estrella
                    </Button>
                    <ConfirmButton
                      small
                      disabled={editing !== null}
                      question="¿Borrar este texto de forma definitiva?"
                      onConfirm={() => writings.remove(writing.id).catch(() => undefined)}
                    />
                  </div>
                </li>
              ),
            )}
          </ul>
        </section>
      ) : null}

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
