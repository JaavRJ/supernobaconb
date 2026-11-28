"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/components/admin/Toast";
import { withoutUndefined } from "@/lib/admin/clean";
import { refreshSite } from "@/lib/admin/refresh";
import type { AboutDoc } from "@/lib/content";

/** Documento `site/about` tal como está en Firestore: cualquier parte puede faltar */
export type AboutData = Partial<AboutDoc>;

/**
 * Lee el documento `site/about` y lo guarda por partes (`setDoc` con `merge`).
 * Tras guardar pide al servidor que el sitio se actualice una sola vez.
 */
export function useSiteAbout() {
  const toast = useToast();
  const [data, setData] = useState<AboutData | null>(null);
  const [exists, setExists] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [{ doc, getDoc }, { getDb }] = await Promise.all([import("firebase/firestore"), import("@/lib/firebase")]);
        const snap = await getDoc(doc(getDb(), "site", "about"));
        if (cancelled) return;
        setExists(snap.exists());
        setData(snap.exists() ? (snap.data() as AboutData) : null);
      } catch {
        if (!cancelled) setError("No se pudo leer el documento. Revisa tu conexión y tus permisos.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /** Guarda solo las claves que se pasan; si falla avisa y lanza el error. */
  const save = useCallback(
    async (part: AboutData) => {
      try {
        const [{ doc, setDoc }, { getDb }] = await Promise.all([import("firebase/firestore"), import("@/lib/firebase")]);
        await setDoc(doc(getDb(), "site", "about"), withoutUndefined(part), { merge: true });
      } catch {
        toast.error("No se pudo guardar. Revisa tu conexión y tus permisos.");
        throw new Error("No se pudo guardar.");
      }
      setData((prev) => ({ ...prev, ...part }));
      const refreshed = await refreshSite();
      if (refreshed.ok) toast.success("Guardado");
      else toast.error(`Guardado, pero el sitio no se actualizó: ${refreshed.error}`);
    },
    [toast],
  );

  return { data, exists, loading, error, save };
}
