import { constellations, getNebulas } from "@/content";
import { isPartPublished } from "@/lib/book/publication";
import { content } from "@/lib/content";
import { scheduledCacheLife } from "@/lib/schedule";
import type { SkySignal } from "../sky/meta";
import { layoutSkyMap, type MapNebulaInput, type SkyMapData } from "./layout3d";

/**
 * Partes publicadas de cada libro. La hora actual se lee dentro de un caché que vence en la siguiente
 * publicación (igual que el índice de partes del libro), así el mapa no obliga a renderizar en cada petición.
 */
async function getPublishedParts(): Promise<Record<string, number[]>> {
  "use cache";
  await scheduledCacheLife();
  const now = new Date();
  const c = await content();
  const result: Record<string, number[]> = {};
  for (const w of c.works) {
    if (w.hidden || w.type !== "libro" || !w.parts?.length) continue;
    result[w.id] = w.parts.filter((p) => isPartPublished(p, now)).map((p) => p.number);
  }
  return result;
}

/** Datos del mapa 3D para el navegador: nada oculto y las nebulosas solo con alias */
export async function getSkyMapData(): Promise<SkyMapData> {
  const c = await content();
  const nebulaEras = getNebulas();
  const nebulaEraIds = new Set(nebulaEras.map((e) => e.id));

  // Cada nebulosa viaja con un nombre neutro; su señal, sin id real, nombre ni obras
  const nebulas: MapNebulaInput[] = nebulaEras.map((era, i) => {
    const id = `nebulosa-${i + 1}`;
    const active = c.getActiveSignal(era.id);
    const signal: SkySignal | null = active
      ? {
          id: `${id}-senal`,
          kind: active.kind,
          content: active.content,
          ...(active.alt !== undefined ? { alt: active.alt } : {}),
        }
      : null;
    return { id, signal, ...(era.signalHref ? { href: era.signalHref } : {}) };
  });

  return layoutSkyMap({
    constellations,
    // Ni las ocultas ni las de una era aún nebulosa: el mapa no debe delatarlas
    works: c.works.filter((w) => !w.hidden && !nebulaEraIds.has(w.era)),
    threads: c.threads,
    nebulas,
    publishedParts: await getPublishedParts(),
  });
}
