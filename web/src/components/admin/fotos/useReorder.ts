"use client";

import { useState } from "react";
import { useToast } from "@/components/admin/Toast";
import { refreshSite } from "@/lib/admin/refresh";

/** Mueve elementos de una lista ya ordenada: guarda los `order` nuevos en un solo lote y refresca el sitio una vez. */
export function useReorder(collectionName: string, sorted: readonly { id: string; order?: number }[]) {
  const toast = useToast();
  const [moving, setMoving] = useState(false);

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
      for (const { p, i } of changed) batch.update(doc(db, collectionName, p.id), { order: i });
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

  return { moving, move };
}
