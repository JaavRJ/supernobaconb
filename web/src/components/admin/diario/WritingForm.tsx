"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/admin/Button";
import { Field } from "@/components/admin/Field";
import { useToast } from "@/components/admin/Toast";
import { getCurrentEra } from "@/content";
import type { WithId } from "@/lib/admin/useAdminCollection";
import { stanzasToText, textToStanzas } from "@/lib/content/stanzas";
import type { WritingKind } from "@/types/content";
import {
  ID_PATTERN,
  KIND_OPTIONS,
  formatDate,
  nextOrder,
  slugify,
  todayIso,
  type WorkDoc,
  type WritingDoc,
} from "./helpers";
import styles from "./Diario.module.css";

/** Un escrito reúne su obra (`works`) y su contenido (`writings`), ambos con el mismo id */
export interface WritingItem {
  id: string;
  work: WithId<WorkDoc>;
  writing: WithId<WritingDoc> | null;
}

export interface WritingSave {
  id: string;
  work: WorkDoc;
  writing: WritingDoc;
}

interface FormState {
  id: string;
  idTouched: boolean;
  title: string;
  kind: WritingKind;
  date: string;
  bookId: string;
  body: string;
  note: string;
  hidden: boolean;
}

interface WritingFormProps {
  /** `null` = escrito nuevo */
  item: WritingItem | null;
  works: WithId<WorkDoc>[];
  writings: WithId<WritingDoc>[];
  onSave: (data: WritingSave) => Promise<void>;
  onCancel: () => void;
}

/** El cuerpo puede venir como texto (Firestore) o, por si acaso, como estrofas */
function bodyText(body: unknown): string {
  if (typeof body === "string") return body;
  if (Array.isArray(body)) return stanzasToText(body as string[][]);
  return "";
}

/** Libro cuya era es la del escrito (el núcleo de esa era) */
function bookOfEra(works: WithId<WorkDoc>[], era: string): string {
  return works.find((w) => w.type === "libro" && w.era === era)?.id ?? "";
}

/** Formulario de un escrito: la obra de la constelación noba y su texto, juntos. */
export function WritingForm({ item, works, writings, onSave, onCancel }: WritingFormProps) {
  const toast = useToast();
  const books = useMemo(() => works.filter((w) => w.type === "libro"), [works]);
  const initialBook = item ? bookOfEra(works, item.work.era) : "";

  const [state, setState] = useState<FormState>(() =>
    item
      ? {
          id: item.id,
          idTouched: true,
          title: item.work.title,
          kind: item.writing?.kind ?? "poema",
          date: item.work.releaseDate ?? "",
          bookId: initialBook,
          body: bodyText(item.writing?.body),
          note: item.writing?.note ?? "",
          hidden: item.work.hidden === true,
        }
      : {
          id: "",
          idTouched: false,
          title: "",
          kind: "poema",
          date: todayIso(),
          bookId: "",
          body: "",
          note: "",
          hidden: false,
        },
  );
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const isNew = item === null;
  const patch = (next: Partial<FormState>) => setState((s) => ({ ...s, ...next }));
  const isProse = state.kind === "texto";
  const blocks = useMemo(() => textToStanzas(state.body), [state.body]);

  const withGeneratedId = (next: Partial<FormState>) =>
    setState((s) => {
      const merged = { ...s, ...next };
      if (!isNew || merged.idTouched) return merged;
      return { ...merged, id: slugify(merged.title) };
    });

  const idError = !isNew
    ? null
    : !state.id
      ? "Escribe el id."
      : !ID_PATTERN.test(state.id)
        ? "Solo minúsculas, números y guiones."
        : works.some((w) => w.id === state.id) || writings.some((w) => w.id === state.id)
          ? "Ya existe una obra o un escrito con ese id."
          : null;
  const titleError = state.title.trim() ? null : "Escribe el título.";
  const dateError = /^\d{4}-\d{2}-\d{2}$/.test(state.date) ? null : "Elige la fecha.";
  const bodyError = blocks.length ? null : "Escribe el texto.";
  const invalid = Boolean(idError || titleError || dateError || bodyError);

  const submit = async () => {
    setShowErrors(true);
    if (invalid) {
      toast.error("Revisa los campos marcados.");
      return;
    }
    const book = books.find((b) => b.id === state.bookId);
    // Con libro, la era es la del libro; sin él, la era encendida actual. Si no cambia el libro al editar, se conserva la que tenía
    const era =
      item && state.bookId === initialBook ? item.work.era : (book?.era ?? getCurrentEra()?.id ?? item?.work.era ?? "");
    if (!era) {
      toast.error("No hay una era encendida: elige un libro.");
      return;
    }
    // En un texto cada bloque es un párrafo; en versos, un bloque es una estrofa
    const lines = isProse ? blocks.map((b) => [b.join(" ")]) : blocks;
    const body = stanzasToText(lines);
    const firstLine = lines[0][0];
    const summary = firstLine.length > 140 ? `${firstLine.slice(0, 137).trimEnd()}…` : firstLine;

    // Se parte de los documentos originales para conservar `order` y cualquier campo que este formulario no toque
    const work: WorkDoc = {
      links: [],
      ...item?.work,
      title: state.title.trim(),
      constellation: "noba",
      type: "escrito",
      era,
      role: "orbita",
      releaseDate: state.date,
      summary,
      href: `/libros/escritos/${item?.id ?? state.id}`,
      hidden: state.hidden || undefined,
      order: item?.work.order ?? nextOrder(works),
    };
    const writing: WritingDoc = {
      ...item?.writing,
      kind: state.kind,
      body,
      note: state.note.trim() || undefined,
      order: item?.writing?.order ?? nextOrder(writings),
    };
    setSaving(true);
    try {
      await onSave({ id: item?.id ?? state.id, work, writing });
      onCancel();
    } catch {
      // useAdminCollection ya avisó del error; se deja el formulario abierto
      setSaving(false);
    }
  };

  const bookOptions = [{ value: "", label: "Ninguno (era actual)" }, ...books.map((b) => ({ value: b.id, label: b.title }))];

  return (
    <section className={styles.form} aria-label={isNew ? "Nuevo escrito" : `Editar ${item.work.title || item.id}`}>
      <h3 className={styles.formTitle}>{isNew ? "Nuevo escrito" : `Editar «${item.work.title || item.id}»`}</h3>

      <Field
        label="Título"
        required
        value={state.title}
        error={showErrors ? titleError : null}
        onChange={(title) => withGeneratedId({ title })}
      />
      {isNew ? (
        <Field
          label="Id"
          required
          value={state.id}
          hint="Es el link del escrito (/libros/escritos/id) y no se puede cambiar después. Solo a-z, 0-9 y guiones."
          error={showErrors ? idError : null}
          onChange={(id) => patch({ id: id.toLowerCase(), idTouched: true })}
        />
      ) : null}

      <div className={styles.grid}>
        <Field
          label="Tipo"
          type="select"
          value={state.kind}
          options={KIND_OPTIONS}
          onChange={(kind) => patch({ kind: kind as WritingKind })}
        />
        <Field
          label="Fecha"
          type="date"
          required
          value={state.date}
          error={showErrors ? dateError : null}
          onChange={(date) => patch({ date })}
        />
        <Field
          label="Libro del que nace"
          type="select"
          value={state.bookId}
          options={bookOptions}
          hint="Si lo eliges, el escrito toma la estética de su era."
          onChange={(bookId) => patch({ bookId })}
        />
      </div>

      <div className={styles.bodyField}>
        <Field
          label="Texto"
          type="textarea"
          rows={16}
          required
          value={state.body}
          hint={
            isProse
              ? "Un párrafo por bloque. Deja una línea en blanco entre párrafos."
              : "Un verso por línea. Deja una línea en blanco entre estrofas."
          }
          error={showErrors ? bodyError : null}
          onChange={(body) => patch({ body })}
        />
      </div>

      <Field
        label="Nota del autor"
        type="textarea"
        rows={3}
        value={state.note}
        hint="Opcional: aparece al pie del escrito."
        onChange={(note) => patch({ note })}
      />
      <Field
        label="Oculto"
        type="checkbox"
        value={state.hidden}
        onChange={(hidden) => patch({ hidden })}
      />

      {blocks.length > 0 || state.title.trim() ? (
        <div className={styles.preview} aria-label="Vista previa del escrito">
          <p className={styles.meta}>Vista previa</p>
          {state.date ? <p className={styles.meta}>{formatDate(state.date)}</p> : null}
          <h4 className={styles.previewTitle}>{state.title}</h4>
          {blocks.map((block, i) =>
            isProse ? (
              <p key={i} className={styles.previewText}>
                {block.join(" ")}
              </p>
            ) : (
              <p key={i} className={styles.stanza}>
                {block.map((line, j) => (
                  <span key={j}>{line}</span>
                ))}
              </p>
            ),
          )}
          {state.note.trim() ? <p className={styles.meta}>{state.note.trim()}</p> : null}
        </div>
      ) : null}

      <div className={styles.row}>
        <Button onClick={submit} disabled={saving}>
          {saving ? "Guardando…" : "Guardar escrito"}
        </Button>
        <Button variant="quiet" onClick={onCancel} disabled={saving}>
          Cancelar
        </Button>
      </div>
    </section>
  );
}
