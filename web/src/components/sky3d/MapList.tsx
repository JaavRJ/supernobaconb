"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { MapArm, MapStar, SkyMapData } from "./layout3d";
import styles from "./SkyMapView.module.css";

interface MapListProps {
  data: SkyMapData;
  /** Orden de los brazos (el de los controles) */
  arms: readonly MapArm[];
  /** Id de la nebulosa abierta, si hay una */
  openNebula: string | null;
  onNebula: (id: string, origin: HTMLElement) => void;
}

/** Cada obra seguida de sus lunas, en el orden del brazo */
function withMoons(arm: MapArm, byId: ReadonlyMap<string, MapStar>, moonsOf: ReadonlyMap<string, MapStar[]>) {
  const rows: MapStar[] = [];
  for (const id of arm.starIds) {
    const star = byId.get(id);
    if (!star) continue;
    rows.push(star, ...(moonsOf.get(id) ?? []));
  }
  return rows;
}

function Row({ star }: { star: MapStar }) {
  const isPart = star.kind === "part";
  const className = `${styles.row} ${isPart ? styles.rowPart : ""}`;
  if (star.href) {
    return (
      <Link href={star.href} prefetch={false} className={className}>
        <span>{star.title}</span>
        <span className={styles.rowMeta}>
          {star.typeLabel} · {star.dateLabel}
        </span>
      </Link>
    );
  }
  return (
    <div className={`${className} ${styles.rowStatic}`}>
      <span>{star.title}</span>
      <span className={styles.rowMeta}>
        {isPart ? `Se publica el ${star.dateLabel}` : `${star.typeLabel} · sin página por ahora`}
      </span>
    </div>
  );
}

/** Lo mismo que el mapa, en texto: todas las obras, partes y la nebulosa, agrupadas por área */
export function MapList({ data, arms, openNebula, onNebula }: MapListProps) {
  const groups = useMemo(() => {
    const byId = new Map(data.stars.map((s) => [s.id, s]));
    const moonsOf = new Map<string, MapStar[]>();
    for (const s of data.stars) {
      if (s.kind !== "part" || !s.orbit) continue;
      moonsOf.set(s.orbit.coreId, [...(moonsOf.get(s.orbit.coreId) ?? []), s]);
    }
    return arms.map((arm) => ({ arm, rows: withMoons(arm, byId, moonsOf) }));
  }, [data, arms]);

  return (
    <section className={styles.list} aria-label="Obras en lista" data-no-drag="">
      <div className={styles.listInner}>
        {groups.map(({ arm, rows }) => (
          <div key={arm.id}>
            <h2 className={styles.listHeading}>{arm.area}</h2>
            <ul className={styles.listItems}>
              {rows.map((star) => (
                <li key={star.id}>
                  <Row star={star} />
                </li>
              ))}
            </ul>
          </div>
        ))}
        {data.nebulas.length > 0 && (
          <div>
            <h2 className={styles.listHeading}>Más allá</h2>
            <ul className={styles.listItems}>
              {data.nebulas.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    className={styles.row}
                    aria-expanded={openNebula === n.id}
                    onClick={(e) => onNebula(n.id, e.currentTarget)}
                  >
                    <span>Una nebulosa</span>
                    <span className={styles.rowMeta}>Ver señal</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
