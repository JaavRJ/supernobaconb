"use client";

import { useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { withBasePath } from "@/lib/base-path";
import { AdminPage } from "@/components/admin/AdminPage";
import { Button } from "@/components/admin/Button";
import { useAdminCollection, type WithId } from "@/lib/admin/useAdminCollection";
import type { ConstellationId, WorkType } from "@/types/content";
import { ObraForm } from "./ObraForm";
import { typeLabel, workState, type WorkDoc } from "./obras";
import styles from "./Obras.module.css";

interface DisciplineWorksProps {
  title: string;
  description: string;
  /** Texto del botón de crear, p. ej. "Nueva obra musical" */
  newLabel: string;
  /** Aviso cuando la disciplina aún no tiene obras */
  emptyText: string;
  /** Tipos de obra de la disciplina: los que lista y los que ofrece el formulario */
  types: WorkType[];
  /** Constelación de la disciplina (fija en el formulario) */
  constellation: ConstellationId;
  /** Lo que va debajo del formulario de una obra ya guardada (canciones, partes…) */
  below?: (work: WithId<WorkDoc>, works: WithId<WorkDoc>[]) => ReactNode;
  /** Bloques extra al final de la lista (Escritos, Diario…) */
  footer?: ReactNode;
}

/** `null` = lista, `"new"` = obra nueva, otro valor = id de la obra abierta */
type View = null | "new" | string;

/** Hoy en la hora de México (AAAA-MM-DD), como el sitio decide qué está publicado */
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date());

function byDateDesc(a: WorkDoc, b: WorkDoc): number {
  return (b.releaseDate ?? "9999").localeCompare(a.releaseDate ?? "9999") || a.title.localeCompare(b.title);
}

interface EditorProps {
  work: WithId<WorkDoc> | null;
  works: WithId<WorkDoc>[];
  save: (id: string, data: WorkDoc) => Promise<void>;
  remove: (id: string) => Promise<void>;
  types: WorkType[];
  constellation: ConstellationId;
  onClose: () => void;
  onSaved: (work: WorkDoc) => void;
  below?: DisciplineWorksProps["below"];
}

/** Formulario de una obra con su contenido debajo. Guarda una copia de la obra al abrirla: los cambios en vivo no pisan lo que se escribe. */
function Editor({ work, works, save, remove, types, constellation, onClose, onSaved, below }: EditorProps) {
  const [initial] = useState(work);
  return (
    <>
      <ObraForm
        initial={initial}
        works={works}
        // Las partes del libro las guarda su propia pestaña: se toman siempre de la copia en vivo
        save={(id, data) => {
          const live = works.find((w) => w.id === id);
          return save(id, live?.parts ? { ...data, parts: live.parts } : data);
        }}
        remove={remove}
        types={types}
        constellation={constellation}
        onClose={onClose}
        onSaved={onSaved}
      />
      {work && below ? below(work, works) : null}
    </>
  );
}

/** Lista, alta y edición de las obras de una disciplina (Música, Literatura, Proceso). */
export function DisciplineWorks({ title, description, newLabel, emptyText, types, constellation, below, footer }: DisciplineWorksProps) {
  const { items, loading, error, save, remove } = useAdminCollection<WorkDoc>("works");
  const param = useSearchParams().get("obra");
  const [view, setView] = useState<View>(param);

  const own = items.filter((w) => types.includes(w.type)).sort(byDateDesc);

  if (view !== null) {
    // Una obra de otro apartado (p. ej. `?obra=` escrito a mano) no se abre aquí
    const work = view === "new" ? null : (items.find((w) => w.id === view && types.includes(w.type)) ?? null);
    const missing = view !== "new" && !work;
    return (
      <AdminPage title={title} description={description}>
        {missing && loading ? <p className={styles.meta}>Cargando…</p> : null}
        {missing && !loading ? (
          <>
            <p className={styles.alert}>No se encontró la obra «{view}».</p>
            <div>
              <Button variant="quiet" small onClick={() => setView(null)}>
                ← Volver a la lista
              </Button>
            </div>
          </>
        ) : null}
        {!missing ? (
          <Editor
            key={view}
            work={work}
            works={items}
            save={save}
            remove={remove}
            types={types}
            constellation={constellation}
            onClose={() => setView(null)}
            onSaved={(saved) => {
              // Una obra nueva pasa a abrirse como existente para mostrar lo que va debajo
              if (view === "new") setView(saved.id);
            }}
            below={below}
          />
        ) : null}
      </AdminPage>
    );
  }

  const now = today();
  const empty = !loading && !error && own.length === 0;

  return (
    <AdminPage
      title={title}
      description={description}
      actions={
        <Button onClick={() => setView("new")} disabled={loading || Boolean(error)}>
          {newLabel}
        </Button>
      }
    >
      {loading ? <p className={styles.meta}>Cargando…</p> : null}
      {error ? <p className={styles.alert}>{error}</p> : null}
      {empty ? <p className={styles.meta}>{emptyText}</p> : null}
      {own.length > 0 ? (
        <ul className={styles.rows}>
          {own.map((w) => {
            const state = workState(w, now);
            return (
              <li key={w.id}>
                <button type="button" className={styles.row} onClick={() => setView(w.id)}>
                  {w.coverSmallUrl || w.coverUrl ? (
                    // Miniatura de Cloudinary en el admin: no necesita next/image
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className={styles.thumb} src={withBasePath(w.coverSmallUrl || w.coverUrl)} alt="" loading="lazy" />
                  ) : (
                    <span className={styles.thumb} aria-hidden="true" />
                  )}
                  <span className={styles.rowText}>
                    <span className={styles.rowTitle}>{w.title}</span>
                    <span className={styles.rowMeta}>
                      {typeLabel(w.type)} · {w.releaseDate ? `${w.releaseDate}${w.dateApproximate ? " (aprox.)" : ""}` : "sin fecha"}
                    </span>
                  </span>
                  <span className={styles.badges}>
                    {state !== "publicada" ? <span className={styles.badge}>{state}</span> : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      {footer}
    </AdminPage>
  );
}
