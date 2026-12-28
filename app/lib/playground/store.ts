/* One store per playground: undo history, local persistence and share links.
   It is an external store on purpose. The server and the hydration pass read
   `getServerSnapshot` (the defaults), then React re-renders with the restored
   state, so saved work never causes a hydration mismatch. */

import { commit, createHistory, redo, undo, type History } from "./history";
import { buildShareUrl, decodeShare, readShareToken } from "./share";

export type StoreOptions<T> = {
  /** localStorage key. Bump the suffix when the shape changes incompatibly. */
  key: string;
  defaults: T;
  /** Rebuild a valid state from untrusted JSON. Must never throw. */
  parse: (raw: unknown) => T;
  /** The part of the state a link should carry. Whatever is left out keeps the visitor's own value. */
  share?: (state: T) => Partial<T>;
  /** Older saved work to pick up when nothing is stored under `key` yet. */
  migrate?: () => unknown;
};

export type PlaygroundStore<T> = ReturnType<typeof createPlaygroundStore<T>>;

export type Snapshot<T> = { state: T; canUndo: boolean; canRedo: boolean; fromLink: boolean };

const SAVE_DELAY = 300;

export function createPlaygroundStore<T>({ key, defaults, parse, share, migrate }: StoreOptions<T>) {
  const listeners = new Set<() => void>();
  const serverSnapshot: Snapshot<T> = { state: defaults, canUndo: false, canRedo: false, fromLink: false };
  let history: History<T> | null = null;
  let snapshot = serverSnapshot;
  let fromLink = false;
  let saveTimer: ReturnType<typeof setTimeout> | undefined;

  const publish = () => {
    if (!history) return;
    snapshot = { state: history.present, canUndo: history.past.length > 0, canRedo: history.future.length > 0, fromLink };
    for (const l of listeners) l();
  };

  const load = (): History<T> => {
    if (history) return history;
    let state = defaults;
    try {
      const saved = localStorage.getItem(key);
      const raw: unknown = saved ? JSON.parse(saved) : migrate?.();
      if (raw) state = parse(raw);
    } catch {
      /* storage blocked or corrupt: start from the defaults */
    }
    history = createHistory(state);
    snapshot = { ...serverSnapshot, state };
    return history;
  };

  const save = () => {
    clearTimeout(saveTimer);
    saveTimer = undefined;
    if (!history) return;
    try {
      localStorage.setItem(key, JSON.stringify(history.present));
    } catch {
      /* storage full or blocked: the session still works */
    }
  };
  const flush = () => {
    if (saveTimer !== undefined) save();
  };

  const apply = (next: History<T>) => {
    if (next === history) return;
    history = next;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, SAVE_DELAY);
    publish();
  };

  /** A shared link is applied as an undoable edit, so local work is never lost. */
  const readLink = async () => {
    const token = readShareToken(window.location.hash);
    if (!token) return;
    // Clear the link before the first await, so it can only be opened once.
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    const raw = await decodeShare(token);
    if (raw === null) return;
    fromLink = true;
    const mine = load();
    apply(commit(mine, parse(share ? { ...mine.present, ...(raw as object) } : raw), null, Date.now()));
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (listeners.size === 1) {
        window.addEventListener("hashchange", readLink);
        window.addEventListener("pagehide", flush);
        void readLink();
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          window.removeEventListener("hashchange", readLink);
          window.removeEventListener("pagehide", flush);
          flush();
        }
      };
    },
    getSnapshot(): Snapshot<T> {
      load();
      return snapshot;
    },
    getServerSnapshot: () => serverSnapshot,
    /** Update the state. Edits with the same tag in quick succession undo together. */
    set(update: T | ((prev: T) => T), tag: string | null = null) {
      const h = load();
      const next = typeof update === "function" ? (update as (prev: T) => T)(h.present) : update;
      apply(commit(h, next, tag, Date.now()));
    },
    /** Change the state without an undo step, for the middle of a drag. */
    live(update: T | ((prev: T) => T)) {
      const h = load();
      const next = typeof update === "function" ? (update as (prev: T) => T)(h.present) : update;
      if (!Object.is(next, h.present)) apply({ ...h, present: next });
    },
    /** Close a drag: everything since `before` becomes one undo step. */
    record(before: T) {
      const h = load();
      if (!Object.is(h.present, before)) apply(commit({ ...h, present: before }, h.present, null, Date.now()));
    },
    undo: () => apply(undo(load())),
    redo: () => apply(redo(load())),
    dismissLink() {
      fromLink = false;
      publish();
    },
    shareUrl: () => buildShareUrl(window.location.origin + window.location.pathname, share ? share(load().present) : load().present),
  };
}
