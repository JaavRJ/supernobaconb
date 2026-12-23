"use client";

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import type { ConstellationId } from "@/types/content";
import { THREAD_LABELS, THREAD_ORDER } from "../sky/meta";
import type { CreateSkyScene, SceneHandle, SceneInsets, SceneView } from "./contract";
import type { SkyMapData } from "./layout3d";
import { MapList } from "./MapList";
import { NebulaPanel } from "./NebulaPanel";
import { StarCard } from "./StarCard";
import { StarLabels, type LabelsHandle } from "./StarLabels";
import styles from "./SkyMapView.module.css";

interface SkyMapViewProps {
  data: SkyMapData;
  /** La escena; se recibe de fuera para que esta interfaz no cargue three */
  createScene: CreateSkyScene;
  /** La escena pintó su primer cuadro */
  onReady: () => void;
  /** No hubo WebGL o se perdió el contexto: quien monta esta vista vuelve al mapa 2D */
  onFail: () => void;
}

/** Orden fijo de los brazos en controles, lista y etiquetas */
const ARM_ORDER: ConstellationId[] = ["supernoba", "noba", "jabi"];
const NARROW_QUERY = "(max-width: 700px)";
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
const ROTATE_STEP = 0.12;
const ZOOM_STEP = 1.25;
const NO_INSETS: SceneInsets = { right: 0, bottom: 0 };

function mediaStore(query: string) {
  return {
    subscribe(onChange: () => void) {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    snapshot: () => window.matchMedia(query).matches,
  };
}
const narrowStore = mediaStore(NARROW_QUERY);
const reducedStore = mediaStore(REDUCED_QUERY);

/** Coincidencia de una media query en vivo; en el servidor y antes de montar es falsa */
function useMedia(store: ReturnType<typeof mediaStore>): boolean {
  return useSyncExternalStore(store.subscribe, store.snapshot, () => false);
}

export function SkyMapView({ data, createScene, onReady, onFail }: SkyMapViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handleRef = useRef<SceneHandle | null>(null);
  const labelsRef = useRef<LabelsHandle>(null);
  const viewRef = useRef<SceneView>({ arm: null, selected: null });
  const insetsRef = useRef<SceneInsets>(NO_INSETS);
  const originRef = useRef<HTMLElement | null>(null);
  const listButtonRef = useRef<HTMLButtonElement>(null);
  const regionRef = useRef<HTMLDivElement>(null);
  const revealTimer = useRef<number | undefined>(undefined);

  const narrow = useMedia(narrowStore);
  const reduced = useMedia(reducedStore);

  const [arm, setArm] = useState<ConstellationId | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  // El contador cambia el texto aunque el aviso sea el mismo, para que se vuelva a anunciar
  const [notice, setNotice] = useState({ text: "", count: 0 });
  const announce = (text: string) => setNotice((n) => ({ text, count: n.count + 1 }));
  /** Verdadero mientras el foco lo mueve el código (al cerrar la ficha): no cuenta como foco de teclado */
  const programmaticFocus = useRef(false);
  /** La escena está enmarcando algo por foco de teclado, sin que el estado lo sepa */
  const revealed = useRef(false);

  const reportReady = useEffectEvent(onReady);
  const reportFail = useEffectEvent(onFail);

  // La escena vive mientras viva el lienzo; si no hay WebGL o se pierde el contexto, se limpia y se cede
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const abort = new AbortController();
    let handle: SceneHandle | null = null;
    const stop = () => {
      abort.abort();
      handleRef.current = null;
      handle?.dispose();
      handle = null;
    };
    const fail = () => {
      if (abort.signal.aborted) return;
      stop();
      reportFail();
    };
    createScene(canvas, data, {
      signal: abort.signal,
      reducedMotion: window.matchMedia(REDUCED_QUERY).matches,
      onFrame: (frame) => labelsRef.current?.update(frame),
      onReady: () => {
        if (!abort.signal.aborted) reportReady();
      },
      onLost: fail,
    }).then((created) => {
      if (abort.signal.aborted) {
        created?.dispose();
        return;
      }
      if (!created) return;
      handle = created;
      handleRef.current = created;
      // Lo que haya cambiado mientras la escena se armaba
      created.setReducedMotion(window.matchMedia(REDUCED_QUERY).matches);
      created.setView(viewRef.current);
      created.setInsets(insetsRef.current);
    }, fail);
    return stop;
  }, [createScene, data]);

  // Movimiento reducido en vivo
  useEffect(() => {
    handleRef.current?.setReducedMotion(reduced);
  }, [reduced]);

  const applyView = useCallback((view: SceneView) => {
    viewRef.current = view;
    handleRef.current?.setView(view);
  }, []);

  useEffect(() => {
    applyView({ arm, selected });
  }, [arm, selected, applyView]);

  const setInsets = useCallback((insets: SceneInsets) => {
    insetsRef.current = insets;
    handleRef.current?.setInsets(insets);
  }, []);

  const arms = useMemo(
    () => ARM_ORDER.flatMap((id) => data.arms.filter((a) => a.id === id)),
    [data.arms],
  );
  const starById = useMemo(() => new Map(data.stars.map((s) => [s.id, s])), [data.stars]);
  const titles = useMemo(() => new Map(data.stars.map((s) => [s.id, s.title])), [data.stars]);
  const selectedStar = selected ? starById.get(selected) : undefined;
  const selectedNebula = selected ? data.nebulas.find((n) => n.id === selected) : undefined;

  const connected = useMemo(() => {
    const ids = new Set<string>();
    if (selected) {
      for (const t of data.threads) {
        if (t.from === selected) ids.add(t.to);
        if (t.to === selected) ids.add(t.from);
      }
    }
    return ids;
  }, [selected, data.threads]);

  // Las lunas muestran texto con su brazo enfocado o con una parte o su libro seleccionados
  const shownMoons = useMemo(() => {
    const ids = new Set<string>();
    const focusCore = selectedStar ? (selectedStar.orbit?.coreId ?? selectedStar.id) : null;
    for (const s of data.stars) {
      if (s.kind !== "part" || !s.orbit) continue;
      if (arm === s.constellation || selected === s.id || focusCore === s.orbit.coreId) ids.add(s.id);
    }
    return ids;
  }, [data.stars, arm, selected, selectedStar]);

  const presentKinds = useMemo(
    () => THREAD_ORDER.filter((k) => data.threads.some((t) => t.kind === k)),
    [data.threads],
  );

  function goArm(next: ConstellationId | null) {
    revealed.current = false;
    setArm(next);
    setSelected(null);
    setListOpen(false);
    const area = next ? arms.find((a) => a.id === next)?.area : null;
    announce(area ? `Viajando a ${area}` : "Volviendo al mapa completo");
  }

  function select(id: string, origin: HTMLElement) {
    originRef.current = origin;
    revealed.current = false;
    setSelected(id);
    // La nebulosa la anuncia su propio panel, una sola vez
    const title = starById.get(id)?.title;
    if (title) announce(`Ficha de ${title}`);
  }

  /** Cierra la ficha o el panel; el foco vuelve a la estrella o a la fila de la lista de la que salió */
  function closeSheet() {
    setSelected(null);
    // Una luna se oculta al cerrar si su brazo no está enfocado: el foco pasa a su núcleo para no perderse
    const coreId = selectedStar?.orbit?.coreId;
    const moonHides = coreId !== undefined && arm !== selectedStar?.constellation && !listOpen;
    const core = moonHides
      ? regionRef.current?.querySelector<HTMLElement>(`button[data-id="${CSS.escape(coreId)}"]`)
      : null;
    const origin = core ?? originRef.current;
    originRef.current = null;
    programmaticFocus.current = true;
    if (origin?.isConnected) origin.focus({ preventScroll: true });
    else regionRef.current?.focus({ preventScroll: true });
    programmaticFocus.current = false;
    announce("Ficha cerrada");
  }

  function toggleList() {
    const next = !listOpen;
    setListOpen(next);
    if (next) setSelected(null);
    announce(next ? "Lista de obras" : "Mapa");
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      // Primero la ficha, luego la lista, luego el mapa completo
      if (selected !== null) closeSheet();
      else if (listOpen) {
        setListOpen(false);
        listButtonRef.current?.focus({ preventScroll: true });
      } else if (arm !== null) goArm(null);
      else return;
      event.preventDefault();
      return;
    }
    // Las flechas y +/- solo valen con el foco en el propio mapa
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return;
    const handle = handleRef.current;
    if (!handle) return;
    switch (event.key) {
      case "ArrowLeft":
        handle.rotateBy(-ROTATE_STEP, 0);
        break;
      case "ArrowRight":
        handle.rotateBy(ROTATE_STEP, 0);
        break;
      case "ArrowUp":
        handle.rotateBy(0, -ROTATE_STEP);
        break;
      case "ArrowDown":
        handle.rotateBy(0, ROTATE_STEP);
        break;
      case "+":
      case "=":
        handle.zoomBy(ZOOM_STEP);
        break;
      case "-":
      case "_":
        handle.zoomBy(1 / ZOOM_STEP);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  return (
    // Región enfocable: con el foco en ella, flechas giran y +/- acercan (el resto se maneja con los botones)
    <div
      ref={regionRef}
      className={styles.root}
      role="region"
      aria-label="Mapa estelar de Supernoba"
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />

      <StarLabels
        ref={labelsRef}
        data={data}
        arms={arms}
        arm={arm}
        selected={selected}
        connected={connected}
        shownMoons={shownMoons}
        inert={listOpen}
        onSelect={select}
        onHover={(id) => handleRef.current?.setHover(id)}
        onReveal={(id, next) => {
          // Con una ficha abierta o con el foco movido por código no se enmarca nada
          if (selected !== null || programmaticFocus.current) return;
          // Solo la escena cambia de vista: el brazo activo y el atenuado siguen como estaban
          window.clearTimeout(revealTimer.current);
          revealed.current = true;
          handleRef.current?.setView({ arm: next, selected: null });
          announce(`Mostrando ${starById.get(id)?.title ?? "una nebulosa"}`);
        }}
        onRevealEnd={() => {
          if (!revealed.current) return;
          // Se espera un momento: si el foco pasa a otra obra fuera de cuadro, no hay ida y vuelta de cámara
          window.clearTimeout(revealTimer.current);
          revealTimer.current = window.setTimeout(() => {
            revealed.current = false;
            handleRef.current?.setView(viewRef.current);
          }, 0);
        }}
      />

      {presentKinds.length > 0 && (
        <ul className={styles.legend} aria-label="Tipos de hilo" data-no-drag="">
          {presentKinds.map((kind) => (
            <li key={kind}>
              <svg className={styles.legendSample} viewBox="0 0 36 8" aria-hidden="true">
                <line data-kind={kind} x1={1} y1={4} x2={35} y2={4} />
              </svg>
              {THREAD_LABELS[kind]}
            </li>
          ))}
        </ul>
      )}

      {selectedStar && (
        <StarCard
          key={selectedStar.id}
          star={selectedStar}
          threads={data.threads}
          titles={titles}
          narrow={narrow}
          onInsets={setInsets}
          onClose={closeSheet}
        />
      )}
      {selectedNebula && (
        <NebulaPanel
          key={selectedNebula.id}
          signal={selectedNebula.signal}
          href={selectedNebula.href}
          reduced={reduced}
          narrow={narrow}
          onInsets={setInsets}
          onClose={closeSheet}
        />
      )}

      <div
        className={styles.controls}
        role="group"
        aria-label="Navegar el mapa"
        data-no-drag=""
        inert={narrow && selected !== null}
      >
        <button type="button" className={styles.control} aria-pressed={arm === null} onClick={() => goArm(null)}>
          Todo el mapa
        </button>
        {arms.map((a) => (
          <button
            key={a.id}
            type="button"
            className={styles.control}
            aria-pressed={arm === a.id}
            onClick={() => goArm(a.id)}
          >
            {a.area}
          </button>
        ))}
        <span className={styles.separator} aria-hidden="true" />
        <button type="button" className={styles.control} aria-label="Alejar" onClick={() => handleRef.current?.zoomBy(1 / ZOOM_STEP)}>
          −
        </button>
        <button type="button" className={styles.control} aria-label="Acercar" onClick={() => handleRef.current?.zoomBy(ZOOM_STEP)}>
          +
        </button>
        <button
          ref={listButtonRef}
          type="button"
          className={styles.control}
          aria-pressed={listOpen}
          onClick={toggleList}
        >
          Ver como lista
        </button>
      </div>

      {listOpen && <MapList data={data} arms={arms} openNebula={selected} onNebula={select} />}

      <p className={styles.srOnly} role="status" aria-live="polite">
        {notice.text}{notice.count % 2 ? " " : ""}
      </p>
    </div>
  );
}
