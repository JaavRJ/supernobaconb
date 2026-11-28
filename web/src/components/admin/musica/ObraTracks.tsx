"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/admin/Button";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { TrackForm } from "@/components/admin/canciones/TrackForm";
import { VideosSection } from "@/components/admin/canciones/VideosSection";
import { formatDuration, type TrackDoc, type WorkDoc } from "@/components/admin/canciones/helpers";
import { useAdminCollection, type WithId } from "@/lib/admin/useAdminCollection";
import styles from "@/components/admin/canciones/Canciones.module.css";

interface ObraTracksProps {
  work: WithId<WorkDoc>;
}

/** `null` = canción nueva; si no, id de la canción que se edita */
type Editing = { trackId: string | null };

/** Canciones y videos de una obra musical, debajo de su formulario. */
export function ObraTracks({ work }: ObraTracksProps) {
  const tracks = useAdminCollection<TrackDoc>("tracks");
  const [editing, setEditing] = useState<Editing | null>(null);

  const own = useMemo(
    () => tracks.items.filter((t) => t.workId === work.id).sort((a, b) => a.number - b.number || a.id.localeCompare(b.id)),
    [tracks.items, work.id],
  );

  const formFor = (track: WithId<TrackDoc> | null) => (
    <TrackForm
      key={track?.id ?? "new"}
      track={track}
      defaultWorkId={work.id}
      works={[work]}
      allTracks={tracks.items}
      onSave={tracks.save}
      onCancel={() => setEditing(null)}
    />
  );

  return (
    <>
      <section className={styles.section} aria-labelledby="canciones-title">
        <div className={styles.groupHead}>
          <h2 className={styles.sectionTitle} id="canciones-title">
            Canciones
          </h2>
          <Button small disabled={Boolean(editing) || tracks.loading || Boolean(tracks.error)} onClick={() => setEditing({ trackId: null })}>
            Nueva canción
          </Button>
        </div>
        <p className={styles.note}>Número, audio, letra por estrofas y créditos de cada canción de esta obra.</p>
        {tracks.loading ? <p className={styles.note}>Cargando…</p> : null}
        {tracks.error ? <p className={styles.alert}>{tracks.error}</p> : null}
        {!tracks.loading && !tracks.error && own.length === 0 && !editing ? (
          <p className={styles.note}>Esta obra todavía no tiene canciones.</p>
        ) : null}
        <ul className={styles.tracks}>
          {own.map((track) =>
            editing?.trackId === track.id ? (
              <li key={track.id}>{formFor(track)}</li>
            ) : (
              <li key={track.id} className={styles.track}>
                <div className={styles.trackInfo}>
                  <span className={styles.trackTitle}>
                    {track.number}. {track.title}
                    {track.explicit ? " (E)" : ""}
                  </span>
                  <span className={styles.meta}>
                    {formatDuration(track.durationSec)} · {track.audioUrl ? "con audio" : "sin audio"} ·{" "}
                    {track.lyrics ? "con letra" : "sin letra"} · id: {track.id}
                  </span>
                </div>
                <div className={styles.row}>
                  <Button variant="quiet" small disabled={Boolean(editing)} onClick={() => setEditing({ trackId: track.id })}>
                    Editar
                  </Button>
                  <ConfirmButton
                    small
                    disabled={Boolean(editing)}
                    question="¿Borrar esta canción?"
                    onConfirm={() => tracks.remove(track.id).catch(() => undefined)}
                  />
                </div>
              </li>
            ),
          )}
        </ul>
        {editing?.trackId === null ? formFor(null) : null}
      </section>

      <VideosSection works={[work]} tracks={tracks.items} ready={!tracks.loading && !tracks.error} workId={work.id} />
    </>
  );
}
