"use client";

import { useMemo, useState } from "react";
import { withBasePath } from "@/lib/base-path";
import { Button } from "@/components/admin/Button";
import { Field } from "@/components/admin/Field";
import { ListEditor } from "@/components/admin/ListEditor";
import { MediaUpload } from "@/components/admin/MediaUpload";
import { useToast } from "@/components/admin/Toast";
import { freeId } from "@/lib/admin/ids";
import type { WithId } from "@/lib/admin/useAdminCollection";
import type { DiaryEntry, Work } from "@/types/content";
import { ID_PATTERN, formatDate, nextOrder, slugify, textToParagraphs, todayIso, type DiaryDoc } from "./helpers";
import styles from "./Diario.module.css";

type DiaryImage = NonNullable<DiaryEntry["images"]>[number];

interface FormState {
  id: string;
  /** El id se dejó de generar porque la artista lo escribió a mano */
  idTouched: boolean;
  date: string;
  title: string;
  text: string;
  images: DiaryImage[];
  workId: string;
}

interface DiaryFormProps {
  /** `null` = entrada nueva */
  entry: WithId<DiaryDoc> | null;
  entries: WithId<DiaryDoc>[];
  works: WithId<Pick<Work, "title" | "type">>[];
  onSave: (id: string, doc: DiaryDoc) => Promise<void>;
  onCancel: () => void;
}

/** Formulario de una entrada del diario: fecha, título, párrafos, imágenes y obra ligada. */
export function DiaryForm({ entry, entries, works, onSave, onCancel }: DiaryFormProps) {
  const toast = useToast();
  const [state, setState] = useState<FormState>(() =>
    entry
      ? {
          id: entry.id,
          idTouched: true,
          date: entry.date,
          title: entry.title,
          text: (entry.paragraphs ?? []).join("\n\n"),
          images: Array.isArray(entry.images) ? entry.images : [],
          workId: entry.workId ?? "",
        }
      : { id: "", idTouched: false, date: todayIso(), title: "", text: "", images: [], workId: "" },
  );
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const isNew = entry === null;
  const patch = (next: Partial<FormState>) => setState((s) => ({ ...s, ...next }));
  const paragraphs = useMemo(() => textToParagraphs(state.text), [state.text]);

  /** Mientras no se escriba a mano, el id sale de la fecha y el título */
  const withGeneratedId = (next: Partial<FormState>) =>
    setState((s) => {
      const merged = { ...s, ...next };
      if (!isNew || merged.idTouched) return merged;
      return { ...merged, id: slugify(`${merged.date} ${merged.title}`) };
    });

  // Las entradas y los proyectos comparten la dirección /proceso/id
  const projectIds = works.filter((w) => w.type === "proyecto").map((w) => w.id);
  const takenByProject = isNew && projectIds.includes(state.id);
  const suggestedId = takenByProject ? freeId(state.id, [...projectIds, ...entries.map((e) => e.id)]) : null;

  const idError = !isNew
    ? null
    : !state.id
      ? "Escribe el id."
      : !ID_PATTERN.test(state.id)
        ? "Solo minúsculas, números y guiones."
        : entries.some((e) => e.id === state.id)
          ? "Ya existe una entrada con ese id."
          : takenByProject
            ? "Ya hay un proyecto con ese id en Proceso: tendrían la misma dirección."
            : null;
  const dateError = /^\d{4}-\d{2}-\d{2}$/.test(state.date) ? null : "Elige la fecha.";
  const titleError = state.title.trim() ? null : "Escribe el título.";
  const textError = paragraphs.length ? null : "Escribe al menos un párrafo.";
  const imageErrors = state.images.map((img) =>
    !img.src ? "Sube la imagen." : !img.alt.trim() ? "Describe la imagen (texto alternativo)." : null,
  );
  const invalid = Boolean(idError || dateError || titleError || textError) || imageErrors.some(Boolean);

  const submit = async () => {
    setShowErrors(true);
    if (invalid) {
      toast.error("Revisa los campos marcados.");
      return;
    }
    const images = state.images.map((img) => ({
      src: img.src,
      width: img.width,
      height: img.height,
      alt: img.alt.trim(),
      caption: img.caption?.trim() || undefined,
    }));
    // Se parte del documento original para conservar `order` y cualquier campo que este formulario no toque
    const doc: DiaryDoc = {
      ...entry,
      date: state.date,
      title: state.title.trim(),
      paragraphs,
      images: images.length ? images : undefined,
      workId: state.workId || undefined,
      order: entry?.order ?? nextOrder(entries),
    };
    setSaving(true);
    try {
      await onSave(entry?.id ?? state.id, doc);
      onCancel();
    } catch {
      // useAdminCollection ya avisó del error; se deja el formulario abierto
      setSaving(false);
    }
  };

  const workOptions = [{ value: "", label: "Ninguna" }, ...works.map((w) => ({ value: w.id, label: w.title }))];
  if (state.workId && !workOptions.some((o) => o.value === state.workId)) {
    workOptions.push({ value: state.workId, label: `${state.workId} (obra no encontrada)` });
  }

  return (
    <section className={styles.form} aria-label={isNew ? "Nueva entrada" : `Editar ${entry.title}`}>
      <h3 className={styles.formTitle}>{isNew ? "Nueva entrada" : `Editar «${entry.title}»`}</h3>

      <div className={styles.grid}>
        <Field
          label="Fecha"
          type="date"
          required
          value={state.date}
          error={showErrors ? dateError : null}
          onChange={(date) => withGeneratedId({ date })}
        />
        <Field
          label="Obra ligada"
          type="select"
          value={state.workId}
          options={workOptions}
          hint="Opcional: la obra de la que habla la entrada."
          onChange={(workId) => patch({ workId })}
        />
      </div>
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
          hint="Es el link de la entrada (/proceso/id) y no se puede cambiar después. Solo a-z, 0-9 y guiones."
          error={showErrors || takenByProject ? idError : null}
          onChange={(id) => patch({ id: id.toLowerCase(), idTouched: true })}
        />
      ) : null}
      {suggestedId ? (
        <div>
          <Button variant="quiet" small onClick={() => patch({ id: suggestedId, idTouched: true })}>
            Usar «{suggestedId}»
          </Button>
        </div>
      ) : null}

      <div className={styles.bodyField}>
        <Field
          label="Texto"
          type="textarea"
          rows={12}
          required
          value={state.text}
          hint="Deja una línea en blanco entre párrafos."
          error={showErrors ? textError : null}
          onChange={(text) => patch({ text })}
        />
      </div>

      <div className={styles.block}>
        <p className={styles.legend}>Imágenes</p>
        <ListEditor<DiaryImage>
          items={state.images}
          onChange={(images) => patch({ images })}
          newItem={() => ({ src: "", width: 0, height: 0, alt: "" })}
          addLabel="Agregar imagen"
          itemName="imagen"
          emptyText="Sin imágenes."
          renderItem={(image, index, update) => (
            <div className={styles.imageRow}>
              <MediaUpload
                kind="image"
                label="Imagen"
                folder="proceso"
                value={image.src || undefined}
                onUploaded={(media) =>
                  update({ ...image, src: media.url, width: media.width ?? image.width, height: media.height ?? image.height })
                }
              />
              <Field
                label="Texto alternativo"
                required
                value={image.alt}
                hint="Describe lo que se ve, para quien no puede verla."
                error={showErrors ? imageErrors[index] : null}
                onChange={(alt) => update({ ...image, alt })}
              />
              <Field
                label="Pie de foto"
                value={image.caption ?? ""}
                onChange={(caption) => update({ ...image, caption })}
              />
            </div>
          )}
        />
      </div>

      {state.title.trim() || paragraphs.length ? (
        <div className={styles.preview} aria-label="Vista previa de la entrada">
          <p className={styles.meta}>Vista previa</p>
          {state.date ? <p className={styles.meta}>{formatDate(state.date)}</p> : null}
          <h4 className={styles.previewTitle}>{state.title}</h4>
          {paragraphs.map((p, i) => (
            <p key={i} className={styles.previewText}>
              {p}
            </p>
          ))}
          {state.images
            .filter((img) => img.src)
            .map((img, i) => (
              <figure key={i} className={styles.previewImage}>
                {/* Vista previa de un archivo de Cloudinary recién elegido: no necesita optimización de next/image */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={withBasePath(img.src)} alt={img.alt} />
                {img.caption ? <figcaption>{img.caption}</figcaption> : null}
              </figure>
            ))}
        </div>
      ) : null}

      <div className={styles.row}>
        <Button onClick={submit} disabled={saving}>
          {saving ? "Guardando…" : "Guardar entrada"}
        </Button>
        <Button variant="quiet" onClick={onCancel} disabled={saving}>
          Cancelar
        </Button>
      </div>
    </section>
  );
}
