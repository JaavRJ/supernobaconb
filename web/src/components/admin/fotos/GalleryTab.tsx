"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/admin/Button";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { Field } from "@/components/admin/Field";
import { MediaUpload } from "@/components/admin/MediaUpload";
import { useToast } from "@/components/admin/Toast";
import { refreshSite } from "@/lib/admin/refresh";
import { useAdminCollection, type WithId } from "@/lib/admin/useAdminCollection";
import { SOURCE_OPTIONS, newPhotoId, nextOrder, sortByOrder, thumbUrl, type PhotoDoc } from "./helpers";
import styles from "./Fotos.module.css";

/** Foto ya subida a Cloudinary que todavía no se guarda: falta su texto alternativo */
interface Pending {
  id: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  source: PhotoDoc["source"];
}

/** Galería: subir, describir (alt obligatorio), ordenar y quitar fotos. */
export function GalleryTab() {
  const toast = useToast();
  const photos = useAdminCollection<PhotoDoc>("photos");
  const [pending, setPending] = useState<Pending[]>([]);
  const [uploadSource, setUploadSource] = useState<PhotoDoc["source"]>("kit");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);

  const sorted = useMemo(() => sortByOrder(photos.items), [photos.items]);
  const empty = !photos.loading && !photos.error && photos.items.length === 0;

  /** Guarda los `order` nuevos en un solo lote y refresca el sitio una vez */
  const move = async (from: number, to: number) => {
    if (to < 0 || to >= sorted.length || moving) return;
    const list = [...sorted];
    const [item] = list.splice(from, 1);
    list.splice(to, 0, item);
    const changed = list.map((p, i) => ({ p, i })).filter(({ p, i }) => p.order !== i);
    if (changed.length === 0) return;
    setMoving(true);
    try {
      const [{ doc, writeBatch }, { getDb }] = await Promise.all([import("firebase/firestore"), import("@/lib/firebase")]);
      const db = getDb();
      const batch = writeBatch(db);
      for (const { p, i } of changed) batch.update(doc(db, "photos", p.id), { order: i });
      await batch.commit();
    } catch {
      toast.error("No se pudo cambiar el orden. Revisa tu conexión y tus permisos.");
      setMoving(false);
      return;
    }
    const refreshed = await refreshSite();
    if (refreshed.ok) toast.success("Orden guardado");
    else toast.error(`Orden guardado, pero el sitio no se actualizó: ${refreshed.error}`);
    setMoving(false);
  };

  const savePending = async (p: Pending) => {
    // Va al final de la galería
    const doc: PhotoDoc = { src: p.src, width: p.width, height: p.height, alt: p.alt.trim(), caption: p.caption.trim() || undefined, source: p.source, order: nextOrder(photos.items) };
    await photos.save(p.id, doc);
    setPending((list) => list.filter((x) => x.id !== p.id));
  };

  return (
    <div className={styles.stack}>
      {photos.loading ? <p className={styles.note}>Cargando…</p> : null}
      {photos.error ? <p className={styles.alert}>{photos.error}</p> : null}
      {empty ? (
        <p className={styles.alert}>
          Todavía no hay fotos en Firestore. Primero importa el contenido (<Link href="/admin/importar">Importar</Link>).
        </p>
      ) : null}

      <section className={styles.panel} aria-label="Subir fotos">
        <h2 className={styles.panelTitle}>Subir fotos</h2>
        <p className={styles.note}>
          El sitio las muestra en blanco y negro. Sube una por una; cada foto queda pendiente hasta que escribas su descripción y la guardes.
        </p>
        <Field
          label="Origen de las nuevas fotos"
          type="select"
          value={uploadSource}
          options={SOURCE_OPTIONS}
          onChange={(v) => setUploadSource(v as PhotoDoc["source"])}
        />
        <MediaUpload
          kind="image"
          label="Foto"
          folder="fotos"
          onUploaded={(media) =>
            setPending((list) => [
              ...list,
              {
                id: newPhotoId(),
                src: media.url,
                width: media.width ?? 0,
                height: media.height ?? 0,
                alt: "",
                caption: "",
                source: uploadSource,
              },
            ])
          }
        />
        {pending.length > 0 ? (
          <ul className={styles.pending}>
            {pending.map((p) => (
              <PendingCard
                key={p.id}
                pending={p}
                onChange={(next) => setPending((list) => list.map((x) => (x.id === p.id ? next : x)))}
                onDiscard={() => setPending((list) => list.filter((x) => x.id !== p.id))}
                onSave={() => savePending(p)}
              />
            ))}
          </ul>
        ) : null}
      </section>

      {sorted.length > 0 ? (
        <ul className={styles.grid} aria-label="Galería">
          {sorted.map((photo, index) => (
            <li key={photo.id} className={styles.photo}>
              {/* Miniatura de Cloudinary: no necesita next/image */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles.thumb} src={thumbUrl(photo.src)} alt={photo.alt} loading="lazy" />
              {editingId === photo.id ? (
                <PhotoEditor
                  photo={photo}
                  onCancel={() => setEditingId(null)}
                  onSave={async (alt, caption, source) => {
                    await photos.save(photo.id, { ...photo, alt, caption: caption || undefined, source });
                    setEditingId(null);
                  }}
                />
              ) : (
                <>
                  <p className={styles.alt}>{photo.alt || "Sin descripción"}</p>
                  {photo.caption ? <p className={styles.meta}>Pie: {photo.caption}</p> : null}
                  <p className={styles.meta}>
                    {index + 1} de {sorted.length} · {photo.source === "libro" ? "Libro" : "Kit de prensa"}
                  </p>
                  <div className={styles.row}>
                    <Button
                      variant="quiet"
                      small
                      disabled={index === 0 || moving}
                      onClick={() => void move(index, index - 1)}
                      aria-label={`Subir foto ${index + 1}`}
                    >
                      ↑
                    </Button>
                    <Button
                      variant="quiet"
                      small
                      disabled={index === sorted.length - 1 || moving}
                      onClick={() => void move(index, index + 1)}
                      aria-label={`Bajar foto ${index + 1}`}
                    >
                      ↓
                    </Button>
                    <Button variant="quiet" small disabled={moving} onClick={() => setEditingId(photo.id)}>
                      Editar
                    </Button>
                    <ConfirmButton
                      small
                      disabled={moving}
                      question="¿Quitar esta foto?"
                      onConfirm={() => photos.remove(photo.id).catch(() => undefined)}
                    >
                      Quitar
                    </ConfirmButton>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function PendingCard({
  pending,
  onChange,
  onDiscard,
  onSave,
}: {
  pending: Pending;
  onChange: (next: Pending) => void;
  onDiscard: () => void;
  onSave: () => Promise<void>;
}) {
  const [saving, setSaving] = useState(false);
  const [showError, setShowError] = useState(false);
  const altError = pending.alt.trim() ? null : "Describe la foto para quien no la ve.";

  const submit = async () => {
    setShowError(true);
    if (altError) return;
    setSaving(true);
    try {
      await onSave();
    } catch {
      // useAdminCollection ya avisó del error; la foto sigue pendiente
      setSaving(false);
    }
  };

  return (
    <li className={styles.pendingCard}>
      {/* Vista previa de una foto recién subida */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.thumb} src={thumbUrl(pending.src)} alt="" />
      <div className={styles.fields}>
        <Field
          label="Descripción (alt)"
          type="textarea"
          rows={3}
          required
          value={pending.alt}
          hint="Obligatoria. Qué se ve en la foto."
          error={showError ? altError : null}
          onChange={(alt) => onChange({ ...pending, alt })}
        />
        <Field
          label="Pie de foto (opcional)"
          value={pending.caption}
          onChange={(caption) => onChange({ ...pending, caption })}
        />
        <Field
          label="Origen"
          type="select"
          value={pending.source}
          options={SOURCE_OPTIONS}
          onChange={(source) => onChange({ ...pending, source: source as PhotoDoc["source"] })}
        />
        <div className={styles.row}>
          <Button onClick={submit} disabled={saving}>
            {saving ? "Guardando…" : "Guardar foto"}
          </Button>
          <Button variant="quiet" onClick={onDiscard} disabled={saving}>
            Descartar
          </Button>
        </div>
      </div>
    </li>
  );
}

function PhotoEditor({
  photo,
  onSave,
  onCancel,
}: {
  photo: WithId<PhotoDoc>;
  onSave: (alt: string, caption: string, source: PhotoDoc["source"]) => Promise<void>;
  onCancel: () => void;
}) {
  const [alt, setAlt] = useState(photo.alt);
  const [caption, setCaption] = useState(photo.caption ?? "");
  const [source, setSource] = useState<PhotoDoc["source"]>(photo.source);
  const [saving, setSaving] = useState(false);
  const [showError, setShowError] = useState(false);
  const altError = alt.trim() ? null : "Describe la foto para quien no la ve.";

  const submit = async () => {
    setShowError(true);
    if (altError) return;
    setSaving(true);
    try {
      await onSave(alt.trim(), caption.trim(), source);
    } catch {
      // useAdminCollection ya avisó del error; se deja abierto
      setSaving(false);
    }
  };

  return (
    <div className={styles.fields}>
      <Field
        label="Descripción (alt)"
        type="textarea"
        rows={3}
        required
        value={alt}
        error={showError ? altError : null}
        onChange={setAlt}
      />
      <Field label="Pie de foto (opcional)" value={caption} onChange={setCaption} />
      <Field label="Origen" type="select" value={source} options={SOURCE_OPTIONS} onChange={(v) => setSource(v as PhotoDoc["source"])} />
      <div className={styles.row}>
        <Button small onClick={submit} disabled={saving}>
          {saving ? "Guardando…" : "Guardar"}
        </Button>
        <Button variant="quiet" small onClick={onCancel} disabled={saving}>
          Cancelar
        </Button>
      </div>
    </div>
  );
}
