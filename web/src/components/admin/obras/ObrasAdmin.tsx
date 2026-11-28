"use client";

import Link from "next/link";
import { useState } from "react";
import { withBasePath } from "@/lib/base-path";
import { AdminPage } from "@/components/admin/AdminPage";
import { Button } from "@/components/admin/Button";
import { constellations } from "@/content";
import { useAdminCollection } from "@/lib/admin/useAdminCollection";
import { ConstellationMap } from "./ConstellationMap";
import { ObraForm } from "./ObraForm";
import { OTHER_TYPES, sectionFor, typeLabel, workState, type WorkDoc } from "./obras";
import styles from "./Obras.module.css";

function byOrderThenDate(a: WorkDoc, b: WorkDoc): number {
  return (a.order ?? 0) - (b.order ?? 0) || a.id.localeCompare(b.id);
}

/** Vista general de las obras: estado de cada una, enlace a su apartado y mapa del cielo. */
export function ObrasAdmin() {
  const { items, loading, error, save, remove } = useAdminCollection<WorkDoc>("works");
  /** Obra de un tipo sin apartado que se edita aquí mismo (copia al abrirla) */
  const [editing, setEditing] = useState<WorkDoc | null>(null);

  if (editing) {
    return (
      <AdminPage title="Obras" description="Datos de la obra, sus imágenes, sus links y su lugar en el cielo.">
        <ObraForm
          key={editing.id}
          initial={editing}
          works={items}
          save={save}
          remove={remove}
          types={OTHER_TYPES}
          onClose={() => setEditing(null)}
        />
      </AdminPage>
    );
  }

  const empty = !loading && !error && items.length === 0;
  const now = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date()); // hora de México, como el sitio

  return (
    <AdminPage
      title="Obras"
      description="Vista general: todas las estrellas del cielo, su estado y su lugar. Cada obra se crea y se edita en su apartado: Música, Literatura o Proceso."
    >
      {loading ? <p className={styles.meta}>Cargando…</p> : null}
      {error ? <p className={styles.alert}>{error}</p> : null}
      {empty ? <p className={styles.alert}>Primero importa el contenido (Importar): todavía no hay obras en Firestore.</p> : null}
      {constellations.map((c) => {
        const own = items.filter((w) => w.constellation === c.id).sort(byOrderThenDate);
        if (own.length === 0) return null;
        const visible = own.filter((w) => !w.hidden);
        return (
          <section key={c.id} className={styles.group} aria-label={c.name}>
            <h2 className={styles.groupTitle}>
              {c.name} <span className={styles.facet}>{c.facet}</span>
            </h2>
            <ul className={styles.rows}>
              {own.map((w) => {
                const state = workState(w, now);
                const section = sectionFor(w.type);
                return (
                  <li key={w.id} className={`${styles.row} ${styles.rowStatic}`}>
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
                      <span className={styles.badge}>{state}</span>
                    </span>
                    {section ? (
                      <Link className={styles.rowLink} href={`${section.href}?obra=${encodeURIComponent(w.id)}`}>
                        Editar en {section.label}
                      </Link>
                    ) : (
                      <Button variant="quiet" small onClick={() => setEditing(w)}>
                        Editar aquí
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
            {visible.length > 0 ? (
              <details className={styles.mapDetails}>
                <summary className={styles.mapSummary}>Mapa del cielo de {c.name}</summary>
                <ConstellationMap works={visible} allWorks={items} save={save} />
              </details>
            ) : null}
          </section>
        );
      })}
    </AdminPage>
  );
}
