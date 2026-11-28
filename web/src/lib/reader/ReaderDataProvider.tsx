"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  createProgressWriter,
  defaultPreferences,
  deleteItem,
  getPreferences,
  initializeProfile,
  listItems,
  listProgress,
  migrateLocalToAccount,
  saveItem,
  savePreferences,
} from "./service";
import { BDUEM_ID, partKey } from "@/lib/book/paths";
import type {
  Bookmark,
  Highlight,
  ItemKind,
  ItemTypes,
  Quote,
  ReaderPreferences,
  ReaderUser,
  ReadingProgress,
} from "./types";

/**
 * Un solo proveedor para toda la zona de lectura: sesión + datos en memoria.
 * Carga todo (cantidades pequeñas) cuando se resuelve la sesión y cada hook
 * filtra por parte. Las escrituras actualizan la pantalla al instante y luego
 * persisten (Firestore con sesión, localStorage sin ella).
 *
 * Es de un libro (`book`): lo que se guarda lleva su `bookId` salvo en BDUEM, que conserva el formato del
 * sitio viejo (sin `bookId`), y cada hook ve solo lo de su libro. Así dos libros nunca comparten resaltados,
 * marcadores, citas ni avance, aunque tengan una "Parte 1" cada uno.
 */

/** El libro que se lee: su slug y su título (para las tarjetas y el enlace de regreso) */
export interface ReaderBook {
  id: string;
  title: string;
}

interface AuthValue {
  user: ReaderUser | null;
  /** true mientras Firebase decide si hay sesión. */
  loading: boolean;
  /** Falso si faltan las variables NEXT_PUBLIC_FIREBASE_*. */
  configured: boolean;
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

interface DataState {
  highlights: Highlight[];
  quotes: Quote[];
  bookmarks: Bookmark[];
  /** Por `partKey(libro, parte)` */
  progress: Record<string, ReadingProgress>;
  preferences: ReaderPreferences;
  /** true cuando los datos ya se cargaron para la sesión actual. */
  ready: boolean;
  /** Mensaje si no se pudieron leer los datos de la cuenta. */
  error: string | null;
}

interface ReaderContextValue {
  book: ReaderBook;
  auth: AuthValue;
  data: DataState;
  uid: string | null;
  upsert: <K extends ItemKind>(kind: K, item: ItemTypes[K]) => Promise<void>;
  remove: (kind: ItemKind, id: string) => Promise<void>;
  setProgress: (progress: ReadingProgress) => void;
  updatePreferences: (patch: Partial<ReaderPreferences>) => Promise<void>;
}

/**
 * Misma comprobación que `hasFirebaseConfig()` de `@/lib/firebase`, repetida
 * aquí para no cargar el SDK de Firebase en el render inicial. Next solo
 * incrusta las variables referenciadas de forma literal.
 */
function hasFirebaseConfig(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
      process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  );
}

const ReaderContext = createContext<ReaderContextValue | null>(null);

const emptyData = (now?: Date): DataState => ({
  highlights: [],
  quotes: [],
  bookmarks: [],
  progress: {},
  preferences: defaultPreferences(now),
  ready: false,
  error: null,
});

function upsertById<T extends { id: string }>(items: T[], item: T): T[] {
  const index = items.findIndex((i) => i.id === item.id);
  if (index < 0) return [...items, item];
  const next = [...items];
  next[index] = item;
  return next;
}

/** Los datos de BDUEM no llevan `bookId`: sin él, el elemento es de BDUEM */
const bookOf = (item: { bookId?: string }) => item.bookId ?? BDUEM_ID;

export function ReaderDataProvider({ book, children }: { book: ReaderBook; children: ReactNode }) {
  const configured = hasFirebaseConfig();
  const [user, setUser] = useState<ReaderUser | null>(null);
  const [authLoading, setAuthLoading] = useState(configured);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<DataState>(() => emptyData(new Date(0)));
  const uid = user?.uid ?? null;

  const uidRef = useRef<string | null>(null);
  const prefsRef = useRef<ReaderPreferences>(data.preferences);
  useEffect(() => {
    uidRef.current = uid;
    prefsRef.current = data.preferences;
  }, [uid, data.preferences]);
  const writer = useRef<ReturnType<typeof createProgressWriter> | null>(null);

  // Sesión: Firebase Auth se importa solo en el navegador.
  useEffect(() => {
    if (!configured) return;
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    const start = async () => {
      try {
        const [{ onAuthStateChanged }, { getFirebaseAuth }] = await Promise.all([
          import("firebase/auth"),
          import("@/lib/firebase"),
        ]);
        if (cancelled) return;
        unsubscribe = onAuthStateChanged(getFirebaseAuth(), (u) => {
          setUser(
            u
              ? {
                  uid: u.uid,
                  displayName: u.displayName,
                  email: u.email,
                  photoURL: u.photoURL,
                }
              : null,
          );
          setAuthLoading(false);
        });
      } catch {
        setAuthLoading(false);
      }
    };
    // El SDK de Auth no debe competir con el primer pintado del texto: se carga cuando el navegador está libre
    // (con un máximo de espera, porque el avance y los resaltados de la cuenta dependen de la sesión).
    let idleId: number | undefined;
    let timerId: ReturnType<typeof setTimeout> | undefined;
    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(() => void start(), { timeout: 1500 });
    } else {
      timerId = setTimeout(() => void start(), 300);
    }
    return () => {
      cancelled = true;
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timerId !== undefined) clearTimeout(timerId);
      unsubscribe?.();
    };
  }, [configured]);

  // Datos: al resolverse la sesión (o cambiar de cuenta) se migra y se carga.
  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    void (async () => {
      try {
        if (user) {
          await initializeProfile(user);
          await migrateLocalToAccount(user.uid, () => cancelled);
        }
        if (cancelled) return;
        const [highlights, quotes, bookmarks, progressList, preferences] =
          await Promise.all([
            listItems("highlights", uid),
            listItems("quotes", uid),
            listItems("bookmarks", uid),
            listProgress(uid),
            getPreferences(uid),
          ]);
        if (cancelled) return;
        setData({
          highlights,
          quotes,
          bookmarks,
          progress: Object.fromEntries(progressList.map((p) => [partKey(bookOf(p), p.partNumber), p])),
          preferences,
          ready: true,
          error: null,
        });
      } catch {
        if (cancelled) return;
        setData({
          ...emptyData(),
          ready: true,
          error: "No se pudieron cargar tus datos de lectura. Revisa tu conexión e inténtalo de nuevo.",
        });
      }
    })();
    return () => {
      cancelled = true;
      // Nada del usuario anterior se muestra ni se escribe con la cuenta nueva.
      setData(emptyData());
    };
    // `user` y `uid` cambian juntos; basta con reaccionar al uid.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, uid]);

  // Progreso: se escribe lo pendiente al ocultar la pestaña y al desmontar.
  useEffect(() => {
    const w = createProgressWriter();
    writer.current = w;
    const onHide = () => {
      if (document.visibilityState === "hidden") w.flush();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", w.flush);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", w.flush);
      w.flush();
      writer.current = null;
    };
  }, []);

  // Al cambiar de cuenta se escribe lo pendiente a nombre de la cuenta anterior.
  useEffect(() => () => writer.current?.flush(), [uid]);

  const signIn = useCallback(async () => {
    setError(null);
    if (!configured) {
      setError("El inicio de sesión no está disponible por ahora.");
      return;
    }
    try {
      const [{ signInWithPopup }, { getFirebaseAuth, getGoogleProvider }] =
        await Promise.all([import("firebase/auth"), import("@/lib/firebase")]);
      await signInWithPopup(getFirebaseAuth(), getGoogleProvider());
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        return;
      }
      setError(
        code === "auth/popup-blocked"
          ? "El navegador bloqueó la ventana. Permite las ventanas emergentes e inténtalo de nuevo."
          : "No se pudo iniciar sesión. Inténtalo de nuevo.",
      );
    }
  }, [configured]);

  const signOut = useCallback(async () => {
    setError(null);
    try {
      writer.current?.flush();
      const [{ signOut: fbSignOut }, { getFirebaseAuth }] = await Promise.all([
        import("firebase/auth"),
        import("@/lib/firebase"),
      ]);
      await fbSignOut(getFirebaseAuth());
    } catch {
      setError("No se pudo cerrar la sesión. Inténtalo de nuevo.");
    }
  }, []);

  const upsert = useCallback(
    async <K extends ItemKind>(kind: K, item: ItemTypes[K]) => {
      const owner = uidRef.current;
      const saved = await saveItem(kind, owner, item);
      if (uidRef.current !== owner) return;
      setData((d) => ({ ...d, [kind]: upsertById(d[kind] as { id: string }[], saved) }));
    },
    [],
  );

  const remove = useCallback(async (kind: ItemKind, id: string) => {
    const owner = uidRef.current;
    await deleteItem(kind, owner, id);
    if (uidRef.current !== owner) return;
    setData((d) => ({ ...d, [kind]: d[kind].filter((i) => i.id !== id) }));
  }, []);

  const setProgress = useCallback((progress: ReadingProgress) => {
    setData((d) => ({
      ...d,
      progress: { ...d.progress, [partKey(bookOf(progress), progress.partNumber)]: progress },
    }));
    writer.current?.schedule(uidRef.current, progress);
  }, []);

  const updatePreferences = useCallback(async (patch: Partial<ReaderPreferences>) => {
    const merged = { ...prefsRef.current, ...patch, hasConfigured: true };
    prefsRef.current = merged;
    setData((d) => ({ ...d, preferences: merged }));
    await savePreferences(uidRef.current, merged);
  }, []);

  const auth = useMemo<AuthValue>(
    () => ({ user, loading: authLoading, configured, error, signIn, signOut }),
    [user, authLoading, configured, error, signIn, signOut],
  );

  const value = useMemo<ReaderContextValue>(
    () => ({ book, auth, data, uid, upsert, remove, setProgress, updatePreferences }),
    [book, auth, data, uid, upsert, remove, setProgress, updatePreferences],
  );

  return <ReaderContext.Provider value={value}>{children}</ReaderContext.Provider>;
}

function useReaderContext(): ReaderContextValue {
  const ctx = useContext(ReaderContext);
  if (!ctx) {
    throw new Error("Falta <ReaderDataProvider> arriba de este componente.");
  }
  return ctx;
}

// ---------------------------------------------------------------------------
// Hooks públicos
// ---------------------------------------------------------------------------

/** Sesión actual y acciones. Sin Firebase configurado: sin sesión y `signIn` da error manejado. */
export function useAuth(): AuthValue {
  return useReaderContext().auth;
}

/** Hora ISO y un id únicos para crear elementos nuevos. */
function newItemId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Marca de libro para lo que se guarda: BDUEM no la lleva (así lo escribió siempre el sitio viejo) */
const bookStamp = (bookId: string) => (bookId === BDUEM_ID ? {} : { bookId });

/** El libro que se está leyendo */
export function useBook(): ReaderBook {
  return useReaderContext().book;
}

/** Los elementos del libro actual, y de una parte si se indica */
function inBook<T extends { bookId?: string; partNumber: number }>(items: T[], bookId: string, part?: number): T[] {
  return items.filter((i) => bookOf(i) === bookId && (part === undefined || i.partNumber === part));
}

export function useHighlights(part?: number) {
  const { book, data, upsert, remove } = useReaderContext();
  const items = useMemo(() => inBook(data.highlights, book.id, part), [data.highlights, book.id, part]);
  const save = useCallback(
    (h: Omit<Highlight, "id" | "createdAt"> & Partial<Pick<Highlight, "id" | "createdAt">>) =>
      upsert("highlights", {
        ...h,
        ...bookStamp(book.id),
        id: h.id ?? newItemId(),
        createdAt: h.createdAt ?? new Date().toISOString(),
      }),
    [upsert, book.id],
  );
  const del = useCallback((id: string) => remove("highlights", id), [remove]);
  return { highlights: items, ready: data.ready, error: data.error, save, remove: del };
}

export function useQuotes(part?: number) {
  const { book, data, upsert, remove } = useReaderContext();
  const items = useMemo(() => inBook(data.quotes, book.id, part), [data.quotes, book.id, part]);
  const save = useCallback(
    (q: Omit<Quote, "id" | "createdAt"> & Partial<Pick<Quote, "id" | "createdAt">>) =>
      upsert("quotes", {
        ...q,
        ...bookStamp(book.id),
        id: q.id ?? newItemId(),
        createdAt: q.createdAt ?? new Date().toISOString(),
      }),
    [upsert, book.id],
  );
  const del = useCallback((id: string) => remove("quotes", id), [remove]);
  return { quotes: items, ready: data.ready, error: data.error, save, remove: del };
}

export function useBookmarks(part?: number) {
  const { book, data, upsert, remove } = useReaderContext();
  const items = useMemo(() => inBook(data.bookmarks, book.id, part), [data.bookmarks, book.id, part]);
  const save = useCallback(
    (b: Omit<Bookmark, "id" | "createdAt"> & Partial<Pick<Bookmark, "id" | "createdAt">>) =>
      upsert("bookmarks", {
        ...b,
        ...bookStamp(book.id),
        id: b.id ?? newItemId(),
        createdAt: b.createdAt ?? new Date().toISOString(),
      }),
    [upsert, book.id],
  );
  const del = useCallback((id: string) => remove("bookmarks", id), [remove]);
  return { bookmarks: items, ready: data.ready, error: data.error, save, remove: del };
}

/** Progreso de una parte; `update` escribe con espera (2 s), no en cada scroll. */
export function useReadingProgress(part: number) {
  const { book, data, setProgress } = useReaderContext();
  const progress = data.progress[partKey(book.id, part)] ?? null;
  const update = useCallback(
    (position: { chapterIndex: number; progress: number; completed?: boolean }) =>
      setProgress({
        ...bookStamp(book.id),
        partNumber: part,
        scrollPosition: 0,
        lastRead: new Date().toISOString(),
        completed: position.completed ?? false,
        chapterIndex: position.chapterIndex,
        progress: Math.min(1, Math.max(0, position.progress)),
      }),
    [book.id, part, setProgress],
  );
  return { progress, ready: data.ready, update };
}

export function usePreferences() {
  const { data, updatePreferences } = useReaderContext();
  return { preferences: data.preferences, ready: data.ready, update: updatePreferences };
}
