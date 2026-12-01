"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { API, STATIONS, STATION_IDS, type RadioState, type StationId } from "@/lib/frecuencias/contract";
import { withBasePath } from "@/lib/base-path";
import styles from "./Terminal.module.css";

export interface TerminalChapter {
  file: string;
  href: string;
}

type Entry =
  | { kind: "chapter"; label: string; href: string }
  | { kind: "sig"; label: string; id: StationId; status?: string }
  | { kind: "dir"; label: string }
  | { kind: "plain"; label: string };

type Line =
  | { id: number; type: "cmd"; prompt: string; text: string }
  | { id: number; type: "out"; text: string }
  | { id: number; type: "entries"; entries: Entry[] };

type Target =
  | { kind: "dir"; path: string[] }
  | { kind: "chapter"; chapter: TerminalChapter }
  | { kind: "sig"; id: StationId }
  | { kind: "hidden" };

const DIR_NAME = "senales";
const HIDDEN_NAME = ".40.6";
const STATUS_LABEL: Record<string, string> = {
  abierta: "abierta",
  disponible: "señal débil",
  bloqueada: "sin recepción",
};

/** Minúsculas y sin acentos: "Señales" y "senales" son lo mismo */
function norm(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/** Resuelve una ruta contra el directorio actual y busca qué hay ahí */
function resolve(arg: string, cwd: string[], chapters: TerminalChapter[]): Target | null {
  const segments = arg.startsWith("/") ? [] : [...cwd];
  for (const part of arg.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      segments.pop();
      continue;
    }
    segments.push(part);
  }
  if (segments.length === 0) return { kind: "dir", path: [] };

  const first = norm(segments[0]);
  if (segments.length === 1) {
    if (first === DIR_NAME) return { kind: "dir", path: [DIR_NAME] };
    if (first === HIDDEN_NAME) return { kind: "hidden" };
    const chapter = chapters.find((c) => norm(c.file) === first || norm(c.file).replace(/\.txt$/, "") === first);
    return chapter ? { kind: "chapter", chapter } : null;
  }
  if (segments.length === 2 && first === DIR_NAME) {
    const second = norm(segments[1]);
    const id = STATION_IDS.find((sid) => {
      const file = norm(STATIONS[sid].file);
      return file === second || file.replace(/\.sig$/, "") === second;
    });
    return id ? { kind: "sig", id } : null;
  }
  return null;
}

/** Prefijo común más largo entre varias cadenas */
function commonPrefix(items: string[]): string {
  let prefix = items[0] ?? "";
  for (const item of items) {
    let i = 0;
    while (i < prefix.length && i < item.length && prefix[i] === item[i]) i++;
    prefix = prefix.slice(0, i);
  }
  return prefix;
}

/**
 * La terminal del final de /superlibro2: ls, cat y compañía, con un camino hacia las frecuencias.
 * No enfoca nada al cargar; la salida se anuncia como log.
 */
export function Terminal({ chapters }: { chapters: TerminalChapter[] }) {
  const router = useRouter();
  const inputId = useId();
  const [lines, setLines] = useState<Line[]>([]);
  const [value, setValue] = useState("");
  const [cwd, setCwd] = useState<string[]>([]);
  const [focused, setFocused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [scrollTick, setScrollTick] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);
  const history = useRef<string[]>([]);
  const historyPos = useRef(-1);

  const inSignals = cwd[0] === DIR_NAME;
  const promptText = inSignals ? "señales $" : "$";

  /** Mantiene el prompt a la vista tras imprimir (no en la primera carga) */
  useEffect(() => {
    if (scrollTick === 0) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    endRef.current?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
  }, [scrollTick]);

  function push(...items: ({ type: "out"; text: string } | { type: "entries"; entries: Entry[] })[]) {
    setLines((prev) => [...prev, ...items.map((item) => ({ ...item, id: nextId.current++ }) as Line)]);
  }

  function echo(text: string) {
    setLines((prev) => [...prev, { id: nextId.current++, type: "cmd", prompt: promptText, text }]);
  }

  function say(...texts: string[]) {
    push(...texts.map((text) => ({ type: "out" as const, text })));
    setScrollTick((n) => n + 1);
  }

  function rootEntries(all: boolean): Entry[] {
    const entries: Entry[] = chapters.map((c) => ({ kind: "chapter", label: c.file, href: c.href }));
    entries.push({ kind: "dir", label: "señales/" });
    if (all) entries.push({ kind: "plain", label: HIDDEN_NAME });
    return entries;
  }

  async function signalEntries(): Promise<Entry[]> {
    let statuses: Map<string, string> | null = null;
    try {
      const response = await fetch(withBasePath(API.state), {
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (response.ok) {
        const data = (await response.json()) as RadioState;
        statuses = new Map(data.stations.map((s) => [s.id, STATUS_LABEL[s.status] ?? ""]));
      }
    } catch {
      statuses = null;
    }
    return STATION_IDS.map((id) => ({
      kind: "sig" as const,
      label: STATIONS[id].file,
      id,
      status: statuses?.get(id) || undefined,
    }));
  }

  async function list(path: string[], all: boolean) {
    if (path[0] === DIR_NAME) {
      const entries = await signalEntries();
      push({ type: "entries", entries });
    } else {
      push({ type: "entries", entries: rootEntries(all) });
    }
    setScrollTick((n) => n + 1);
  }

  function openSignal(id: StationId | null) {
    say("Abriendo frecuencia…");
    router.push(id ? `/frecuencias?senal=${id}` : "/frecuencias");
  }

  /** Lo que hace un clic en un nombre de la lista, igual que escribirlo */
  function clickEntry(entry: Entry) {
    if (busy) return;
    if (entry.kind === "sig") {
      echo(`abrir señales/${entry.label}`);
      openSignal(entry.id);
    } else if (entry.kind === "dir") {
      echo("ls señales");
      setBusy(true);
      void list([DIR_NAME], false).finally(() => setBusy(false));
    }
  }

  async function run(raw: string) {
    const input = raw.trim();
    echo(raw);
    if (!input) return;

    const [word, ...rest] = input.split(/\s+/);
    const cmd = norm(word);
    const args = rest.filter((a) => !a.startsWith("-") || a === "-");
    const flags = rest.filter((a) => a.startsWith("-") && a !== "-").join("");
    const arg = args[0];

    switch (cmd) {
      case "ayuda":
      case "help":
        say(
          "ls [-a]          lista lo que hay aquí",
          "cd <carpeta>     entra a una carpeta (cd .. sale)",
          "pwd              dónde estás",
          "cat <archivo>    abre un capítulo o una señal",
          "sintonizar       gira el dial",
          "clear            limpia la pantalla",
          "exit             vuelve al cielo",
          "Prueba con ls señales.",
        );
        return;
      case "ls": {
        const target = arg ? resolve(arg, cwd, chapters) : { kind: "dir" as const, path: cwd };
        if (!target) return say(`ls: ${arg}: no existe`);
        if (target.kind === "dir") return list(target.path, flags.includes("a"));
        if (target.kind === "chapter") return say(target.chapter.file);
        if (target.kind === "sig") return say(STATIONS[target.id].file);
        return say(HIDDEN_NAME);
      }
      case "cd": {
        if (!arg) {
          setCwd([]);
          return;
        }
        const target = resolve(arg, cwd, chapters);
        if (!target) return say(`cd: ${arg}: no existe`);
        if (target.kind !== "dir") return say(`cd: ${arg}: no es una carpeta`);
        setCwd(target.path);
        return;
      }
      case "pwd":
        return say(inSignals ? "/superlibro2/señales" : "/superlibro2");
      case "cat":
      case "open":
      case "abrir":
      case "less": {
        if (!arg) return say(`Uso: ${word} <archivo>`);
        const target = resolve(arg, cwd, chapters);
        if (!target) return say(`${word}: ${arg}: no existe`);
        if (target.kind === "dir") return say(`${word}: ${arg}: es una carpeta`);
        if (target.kind === "chapter") {
          say(`Abriendo ${target.chapter.file}…`);
          router.push(target.chapter.href);
          return;
        }
        if (target.kind === "sig") return openSignal(target.id);
        return openSignal(null);
      }
      case "40.6":
        return openSignal(null);
      case "sintonizar": {
        const target = arg ? resolve(arg, cwd, chapters) : null;
        return openSignal(target?.kind === "sig" ? target.id : null);
      }
      case "clear":
      case "limpiar":
        setLines([]);
        return;
      case "whoami":
        return say("un oyente");
      case "exit":
      case "salir":
        say("Hasta luego.");
        router.push("/");
        return;
      default:
        return say(`${word}: no se encuentra. Escribe ayuda.`);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const raw = value;
    setValue("");
    if (raw.trim()) history.current.push(raw);
    historyPos.current = -1;
    setBusy(true);
    void run(raw).finally(() => setBusy(false));
  }

  /** Completa solo si lo escrito coincide con algún nombre; si no, Tab sigue su camino */
  function complete(): boolean {
    const match = /^(\S+\s+)(.*)$/.exec(value);
    if (!match || !match[2]) return false;
    const [, head, token] = match;
    const slash = token.lastIndexOf("/");
    const dirPart = token.slice(0, slash + 1);
    const base = token.slice(slash + 1);

    const folder = resolve(dirPart || ".", cwd, chapters);
    if (folder?.kind !== "dir") return false;
    const names: string[] =
      folder.path[0] === DIR_NAME
        ? STATION_IDS.map((id) => STATIONS[id].file)
        : [...chapters.map((c) => c.file), "señales/", ...(base.startsWith(".") ? [HIDDEN_NAME] : [])];

    const matches = names.filter((name) => norm(name).startsWith(norm(base)));
    if (matches.length === 0) return false;
    const completed = head + dirPart + commonPrefix(matches);
    // Sin nada que añadir, Tab sale del campo: no hay trampa de teclado
    if (completed === value || !base) return false;
    setValue(completed);
    return true;
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const past = history.current;
    if (event.key === "ArrowUp" && past.length > 0) {
      event.preventDefault();
      historyPos.current = historyPos.current < 0 ? past.length - 1 : Math.max(0, historyPos.current - 1);
      setValue(past[historyPos.current]);
    } else if (event.key === "ArrowDown" && historyPos.current >= 0) {
      event.preventDefault();
      historyPos.current += 1;
      if (historyPos.current >= past.length) {
        historyPos.current = -1;
        setValue("");
      } else {
        setValue(past[historyPos.current]);
      }
    } else if (event.key === "Tab" && !event.shiftKey && complete()) {
      event.preventDefault();
    }
  }

  return (
    <div
      id="terminal"
      className={styles.terminal}
      onClick={(event) => {
        const target = event.target as HTMLElement;
        if (target.closest("a, button")) return;
        if (window.getSelection()?.toString()) return;
        inputRef.current?.focus();
      }}
    >
      <div role="log" aria-label="Salida de la terminal" className={styles.log}>
        {lines.map((line) => {
          if (line.type === "cmd") {
            return (
              <p key={line.id} className={styles.cmd}>
                <span className={styles.prompt}>{line.prompt}</span> {line.text}
              </p>
            );
          }
          if (line.type === "out") {
            return (
              <p key={line.id} className={styles.out}>
                {line.text}
              </p>
            );
          }
          return (
            <ul key={line.id} className={styles.entries}>
              {line.entries.map((entry) => (
                <li key={entry.label}>
                  {entry.kind === "chapter" ? (
                    <a href={entry.href} className={styles.item}>
                      {entry.label}
                    </a>
                  ) : entry.kind === "plain" ? (
                    <span className={styles.plain}>{entry.label}</span>
                  ) : (
                    <button type="button" className={styles.item} onClick={() => clickEntry(entry)}>
                      {entry.label}
                    </button>
                  )}
                  {entry.kind === "sig" && entry.status ? <span className={styles.status}> {entry.status}</span> : null}
                </li>
              ))}
            </ul>
          );
        })}
      </div>

      <form className={styles.form} onSubmit={onSubmit}>
        <label htmlFor={inputId} className={styles.srOnly}>
          Terminal: escribe un comando
        </label>
        <span className={styles.prompt} aria-hidden="true">
          {promptText}
        </span>
        <span className={styles.field}>
          <span className={styles.shown} aria-hidden="true">
            {value}
            <span className={focused ? styles.cursor : `${styles.cursor} ${styles.idle}`} />
          </span>
          <input
            id={inputId}
            ref={inputRef}
            className={styles.input}
            type="text"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={onKeyDown}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
          />
        </span>
      </form>
      <div ref={endRef} aria-hidden="true" />
    </div>
  );
}
