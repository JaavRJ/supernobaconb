"use client";

import { useState } from "react";
import { Button } from "@/components/admin/Button";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { Field } from "@/components/admin/Field";
import { useToast } from "@/components/admin/Toast";
import { refreshSite } from "@/lib/admin/refresh";
import { writeWorkParts, type BookPartMeta } from "./data";
import styles from "./Libro.module.css";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

interface PartsTabProps {
  bookId: string;
  /** Partes guardadas del libro */
  parts: BookPartMeta[];
  /** Se llama con la lista ya guardada, para que las demás pestañas la vean */
  onSaved: (parts: BookPartMeta[]) => void;
}

/** Títulos, subtítulos y fechas de publicación de las partes (campo `parts` de la obra del libro). */
export function PartsTab({ bookId, parts: saved, onSaved }: PartsTabProps) {
  const toast = useToast();
  const [parts, setParts] = useState<BookPartMeta[]>(saved);
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const update = (index: number, patch: Partial<BookPartMeta>) =>
    setParts(parts.map((p, i) => (i === index ? { ...p, ...patch } : p)));

  const addPart = () => setParts([...parts, { number: parts.length + 1, title: "", releaseDate: "" }]);

  /** Solo la última: el lector numera las partes de corrido (1, 2, 3…) */
  const removeLast = () => setParts(parts.slice(0, -1));

  const invalid = parts.some((p) => !p.title.trim() || !DATE.test(p.releaseDate));

  const save = async () => {
    setShowErrors(true);
    if (invalid) {
      toast.error("Cada parte necesita título y fecha.");
      return;
    }
    const next = parts.map((p) => ({
      number: p.number,
      title: p.title.trim(),
      subtitle: p.subtitle?.trim() || undefined,
      releaseDate: p.releaseDate,
    }));
    setSaving(true);
    try {
      await writeWorkParts(bookId, next);
    } catch {
      toast.error("No se pudo guardar. Revisa tu conexión y tus permisos.");
      setSaving(false);
      return;
    }
    onSaved(next);
    const refreshed = await refreshSite(["book", "content"]);
    if (refreshed.ok) toast.success("Partes guardadas");
    else toast.error(`Guardado, pero el sitio no se actualizó: ${refreshed.error}`);
    setSaving(false);
  };

  return (
    <div className={styles.stack}>
      <p className={styles.note}>
        Una parte se abre en el sitio al llegar su fecha (día de México). Puede tardar hasta una hora en abrirse si nadie la ha visitado.
      </p>
      {parts.length === 0 ? <p className={styles.note}>Este libro todavía no tiene partes. Agrega la primera.</p> : null}
      <ul className={styles.cards}>
        {parts.map((part, index) => (
          <li key={part.number} className={styles.card}>
            <h2 className={styles.cardTitle}>Parte {part.number}</h2>
            <Field
              label="Título"
              required
              value={part.title}
              error={showErrors && !part.title.trim() ? "Escribe el título." : null}
              onChange={(title) => update(index, { title })}
            />
            <Field label="Subtítulo" value={part.subtitle ?? ""} onChange={(subtitle) => update(index, { subtitle })} />
            <Field
              label="Fecha de publicación"
              type="date"
              required
              value={part.releaseDate}
              error={showErrors && !DATE.test(part.releaseDate) ? "Elige la fecha." : null}
              onChange={(releaseDate) => update(index, { releaseDate })}
            />
          </li>
        ))}
      </ul>
      <div className={styles.row}>
        <Button onClick={save} disabled={saving}>
          {saving ? "Guardando…" : "Guardar partes"}
        </Button>
        <Button variant="quiet" onClick={addPart} disabled={saving}>
          Agregar parte
        </Button>
        {parts.length > 0 ? (
          <ConfirmButton small question="¿Quitar la última parte? (su texto no se borra)" onConfirm={removeLast} disabled={saving}>
            Quitar la última
          </ConfirmButton>
        ) : null}
      </div>
    </div>
  );
}
