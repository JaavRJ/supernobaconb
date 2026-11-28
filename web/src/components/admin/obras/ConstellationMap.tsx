"use client";

import { useState } from "react";
import { Button } from "@/components/admin/Button";
import { Field } from "@/components/admin/Field";
import type { WithId } from "@/lib/admin/useAdminCollection";
import { SkyMap } from "./SkyMap";
import type { WorkDoc } from "./obras";
import styles from "./Obras.module.css";

interface ConstellationMapProps {
  /** Obras visibles de una sola constelación */
  works: WithId<WorkDoc>[];
  /** Todas las obras del cielo (para ver las estrellas de las demás constelaciones) */
  allWorks: WithId<WorkDoc>[];
  save: (id: string, data: WorkDoc) => Promise<void>;
}

/** Posición pendiente de guardar por obra; `null` = volver a automática */
type Pending = Record<string, { x: number; y: number } | null>;

/** Mapa de una constelación: se elige una estrella, se arrastra y se guarda su `skyPosition`. */
export function ConstellationMap({ works, allWorks, save }: ConstellationMapProps) {
  const [selectedId, setSelectedId] = useState(works[0]?.id ?? "");
  const [pending, setPending] = useState<Pending>({});
  const [saving, setSaving] = useState(false);

  const selected = works.find((w) => w.id === selectedId) ?? works[0];
  if (!selected) return null;

  const withPending = (w: WithId<WorkDoc>): WithId<WorkDoc> =>
    w.id in pending ? { ...w, skyPosition: pending[w.id] ?? undefined } : w;
  const current = withPending(selected);
  const dirty = selected.id in pending;

  const submit = async () => {
    setSaving(true);
    try {
      await save(selected.id, current);
      setPending((p) => {
        const next = { ...p };
        delete next[selected.id];
        return next;
      });
    } catch {
      // useAdminCollection ya avisó del error
    }
    setSaving(false);
  };

  return (
    <div className={styles.mapBox}>
      <Field
        label="Estrella que se mueve"
        type="select"
        value={selected.id}
        options={works.map((w) => ({ value: w.id, label: w.title }))}
        onChange={setSelectedId}
      />
      <SkyMap
        key={selected.id}
        work={current}
        others={allWorks.filter((w) => w.id !== selected.id).map(withPending)}
        onChange={(position) => setPending((p) => ({ ...p, [selected.id]: position ?? null }))}
      />
      <div className={styles.actions}>
        <Button onClick={submit} disabled={!dirty || saving}>
          {saving ? "Guardando…" : "Guardar posición"}
        </Button>
        {dirty ? (
          <Button
            variant="quiet"
            disabled={saving}
            onClick={() =>
              setPending((p) => {
                const next = { ...p };
                delete next[selected.id];
                return next;
              })
            }
          >
            Descartar cambios
          </Button>
        ) : null}
      </div>
    </div>
  );
}
