"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/admin/Button";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { Field } from "@/components/admin/Field";
import { MediaUpload } from "@/components/admin/MediaUpload";
import { useToast } from "@/components/admin/Toast";
import { freeId } from "@/lib/admin/ids";
import { useAdminCollection, type WithId } from "@/lib/admin/useAdminCollection";
import { isHttpUrl, nextOrder, slugify, sortByOrder, thumbUrl, type ProductDoc, type WorkRef } from "./helpers";
import { useReorder } from "./useReorder";
import styles from "./Fotos.module.css";

interface FormState {
  name: string;
  format: string;
  description: string;
  price: string;
  imageSrc: string;
  imageWidth: number;
  imageHeight: number;
  imageAlt: string;
  buyUrl: string;
  buyStore: string;
  workId: string;
}

const NO_WORK = "";

function initialState(product: WithId<ProductDoc> | null): FormState {
  return {
    name: product?.name ?? "",
    format: product?.format ?? "",
    description: product?.description ?? "",
    price: product?.price ?? "",
    imageSrc: product?.image?.src ?? "",
    imageWidth: product?.image?.width ?? 0,
    imageHeight: product?.image?.height ?? 0,
    imageAlt: product?.image?.alt ?? "",
    buyUrl: product?.buy?.url ?? "",
    buyStore: product?.buy?.store ?? "",
    workId: product?.workId ?? NO_WORK,
  };
}

/** Tienda: productos con imagen, precio opcional, link de compra y obra ligada. */
export function ShopTab() {
  const products = useAdminCollection<ProductDoc>("products");
  const works = useAdminCollection<WorkRef>("works");
  /** `"new"` = producto nuevo; si no, id del que se edita */
  const [editing, setEditing] = useState<string | null>(null);

  const sorted = useMemo(() => sortByOrder(products.items), [products.items]);
  const { moving, move } = useReorder("products", sorted);
  const workOptions = useMemo(
    () => [
      { value: NO_WORK, label: "Ninguna" },
      ...[...works.items].sort((a, b) => a.title.localeCompare(b.title)).map((w) => ({ value: w.id, label: w.title })),
    ],
    [works.items],
  );
  const workTitle = (id?: string) => (id ? (works.items.find((w) => w.id === id)?.title ?? id) : null);

  const loading = products.loading || works.loading;
  const error = products.error ?? works.error;
  const empty = !loading && !error && products.items.length === 0;

  const form = (product: WithId<ProductDoc> | null) => (
    <ProductForm
      key={product?.id ?? "new"}
      product={product}
      all={products.items}
      workOptions={workOptions}
      onSave={products.save}
      onCancel={() => setEditing(null)}
    />
  );

  return (
    <div className={styles.stack}>
      {loading ? <p className={styles.note}>Cargando…</p> : null}
      {error ? <p className={styles.alert}>{error}</p> : null}
      {empty ? (
        <p className={styles.alert}>
          Todavía no hay productos en Firestore. Primero importa el contenido (<Link href="/admin/importar">Importar</Link>), o crea el primero aquí.
        </p>
      ) : null}

      <div className={styles.row}>
        <Button disabled={editing !== null || moving || loading || Boolean(error)} onClick={() => setEditing("new")}>
          Nuevo producto
        </Button>
      </div>
      {editing === "new" ? form(null) : null}

      <ul className={styles.list}>
        {sorted.map((product, index) =>
          editing === product.id ? (
            <li key={product.id}>{form(product)}</li>
          ) : (
            <li key={product.id} className={styles.item}>
              {product.image?.src ? (
                // Miniatura de Cloudinary: no necesita next/image
                // eslint-disable-next-line @next/next/no-img-element
                <img className={styles.productThumb} src={thumbUrl(product.image.src, 200)} alt={product.image.alt} loading="lazy" />
              ) : null}
              <div className={styles.itemInfo}>
                <span className={styles.itemTitle}>{product.name}</span>
                <span className={styles.meta}>
                  {product.format}
                  {product.price ? ` · ${product.price}` : ""}
                  {workTitle(product.workId) ? ` · ${workTitle(product.workId)}` : ""}
                </span>
              </div>
              <div className={styles.row}>
                <Button
                  variant="quiet"
                  small
                  disabled={index === 0 || moving || editing !== null}
                  onClick={() => void move(index, index - 1)}
                  aria-label={`Subir ${product.name}`}
                >
                  ↑
                </Button>
                <Button
                  variant="quiet"
                  small
                  disabled={index === sorted.length - 1 || moving || editing !== null}
                  onClick={() => void move(index, index + 1)}
                  aria-label={`Bajar ${product.name}`}
                >
                  ↓
                </Button>
                <Button variant="quiet" small disabled={moving || editing !== null} onClick={() => setEditing(product.id)}>
                  Editar
                </Button>
                <ConfirmButton
                  small
                  disabled={moving || editing !== null}
                  question="¿Borrar este producto?"
                  onConfirm={() => products.remove(product.id).catch(() => undefined)}
                />
              </div>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}

function ProductForm({
  product,
  all,
  workOptions,
  onSave,
  onCancel,
}: {
  product: WithId<ProductDoc> | null;
  all: WithId<ProductDoc>[];
  workOptions: { value: string; label: string }[];
  onSave: (id: string, doc: ProductDoc) => Promise<void>;
  onCancel: () => void;
}) {
  const toast = useToast();
  const [state, setState] = useState<FormState>(() => initialState(product));
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const patch = (next: Partial<FormState>) => setState((s) => ({ ...s, ...next }));
  const isNew = product === null;

  const nameError = state.name.trim() ? null : "Escribe el nombre.";
  const formatError = state.format.trim() ? null : "Escribe el formato (por ejemplo, Libro impreso).";
  const descriptionError = state.description.trim() ? null : "Escribe la descripción.";
  const imageError = state.imageSrc ? null : "Sube la imagen del producto.";
  const altError = state.imageSrc && !state.imageAlt.trim() ? "Describe la imagen." : null;
  const storeError = state.buyStore.trim() ? null : "Escribe el nombre de la tienda.";
  const urlError = isHttpUrl(state.buyUrl) ? null : "Escribe la URL completa (https://…).";
  const invalid = Boolean(nameError || formatError || descriptionError || imageError || altError || storeError || urlError);

  /** Id nuevo a partir del nombre, sin chocar con los existentes */
  const makeId = () =>
    freeId(
      slugify(state.name) || "producto",
      all.map((p) => p.id),
    );

  const submit = async () => {
    setShowErrors(true);
    if (invalid) {
      toast.error("Revisa los campos marcados.");
      return;
    }
    // Se parte del documento original para conservar `order` y cualquier campo que este formulario no toque
    const doc: ProductDoc = {
      ...product,
      name: state.name.trim(),
      format: state.format.trim(),
      description: state.description.trim(),
      image: { src: state.imageSrc, width: state.imageWidth, height: state.imageHeight, alt: state.imageAlt.trim() },
      price: state.price.trim() || undefined,
      buy: { url: state.buyUrl.trim(), store: state.buyStore.trim() },
      workId: state.workId || undefined,
      order: product?.order ?? nextOrder(all),
    };
    setSaving(true);
    try {
      await onSave(product?.id ?? makeId(), doc);
      onCancel();
    } catch {
      // useAdminCollection ya avisó del error; se deja el formulario abierto
      setSaving(false);
    }
  };

  return (
    <section className={styles.form} aria-label={isNew ? "Nuevo producto" : `Editar ${product.name}`}>
      <h3 className={styles.formTitle}>{isNew ? "Nuevo producto" : `Editar «${product.name}»`}</h3>
      <div className={styles.twoCols}>
        <Field label="Nombre" required value={state.name} error={showErrors ? nameError : null} onChange={(name) => patch({ name })} />
        <Field
          label="Formato"
          required
          value={state.format}
          placeholder="Libro impreso"
          error={showErrors ? formatError : null}
          onChange={(format) => patch({ format })}
        />
      </div>
      <Field
        label="Descripción"
        type="textarea"
        rows={4}
        required
        value={state.description}
        error={showErrors ? descriptionError : null}
        onChange={(description) => patch({ description })}
      />
      <Field
        label="Precio (opcional)"
        value={state.price}
        placeholder="$350 MXN"
        hint="Texto libre; si lo dejas vacío no se muestra precio."
        onChange={(price) => patch({ price })}
      />

      <div className={styles.block}>
        <MediaUpload
          kind="image"
          label="Imagen"
          folder="tienda"
          value={state.imageSrc ? thumbUrl(state.imageSrc, 600) : undefined}
          onUploaded={(media) => patch({ imageSrc: media.url, imageWidth: media.width ?? 0, imageHeight: media.height ?? 0 })}
        />
        {showErrors && imageError ? (
          <p className={styles.fieldError} role="alert">
            {imageError}
          </p>
        ) : null}
        <Field
          label="Descripción de la imagen (alt)"
          value={state.imageAlt}
          error={showErrors ? altError : null}
          onChange={(imageAlt) => patch({ imageAlt })}
        />
      </div>

      <div className={styles.twoCols}>
        <Field
          label="Tienda"
          required
          value={state.buyStore}
          placeholder="Amazon"
          error={showErrors ? storeError : null}
          onChange={(buyStore) => patch({ buyStore })}
        />
        <Field
          label="URL de compra"
          type="url"
          required
          value={state.buyUrl}
          placeholder="https://…"
          error={showErrors ? urlError : null}
          onChange={(buyUrl) => patch({ buyUrl })}
        />
      </div>
      <Field label="Obra ligada (opcional)" type="select" value={state.workId} options={workOptions} onChange={(workId) => patch({ workId })} />

      <div className={styles.row}>
        <Button onClick={submit} disabled={saving}>
          {saving ? "Guardando…" : "Guardar producto"}
        </Button>
        <Button variant="quiet" onClick={onCancel} disabled={saving}>
          Cancelar
        </Button>
      </div>
    </section>
  );
}
