/* Undo/redo as a plain value. Edits that share a `tag` and land within
   `COALESCE_MS` collapse into one step, so a slider drag is a single undo. */

export type History<T> = {
  past: T[];
  present: T;
  future: T[];
  tag: string | null;
  at: number;
};

const LIMIT = 100;
export const COALESCE_MS = 600;

export const createHistory = <T,>(present: T): History<T> => ({ past: [], present, future: [], tag: null, at: 0 });

export function commit<T>(h: History<T>, next: T, tag: string | null, now: number): History<T> {
  if (Object.is(next, h.present)) return h;
  if (tag !== null && tag === h.tag && now - h.at < COALESCE_MS && h.past.length > 0) {
    return { ...h, present: next, future: [], at: now };
  }
  return { past: [...h.past, h.present].slice(-LIMIT), present: next, future: [], tag, at: now };
}

export function undo<T>(h: History<T>): History<T> {
  if (!h.past.length) return h;
  return { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future], tag: null, at: 0 };
}

export function redo<T>(h: History<T>): History<T> {
  if (!h.future.length) return h;
  return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1), tag: null, at: 0 };
}
