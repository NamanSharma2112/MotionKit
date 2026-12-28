/* The canvas document, in the shared playground store: undo, saving between
   visits and share links. Everything restored goes through `parseDoc`. */

import { useSyncExternalStore } from "react";
import { bool, hex, isDict, list, num, oneOf, text, type Dict } from "../lib/playground/validate";
import { createPlaygroundStore } from "../lib/playground/store";
import { DEFAULT_BOARD } from "./editorConfig";
import { parsePath } from "./path";
import { newId, type Shape } from "./shapes";

export type Board = { w: number; h: number };
export type Doc = { shapes: Shape[]; board: Board };

export const MAX_SHAPES = 3000;
export const MAX_BOARD = 8192;
const INITIAL: Doc = { shapes: [], board: DEFAULT_BOARD };
const TYPES = ["path", "rect", "circle", "ellipse", "line", "polygon", "text"] as const;
const FAR = 1e5;

const paint = (v: unknown) => (v === "none" ? "none" : hex(v, "none"));
const dash = (v: unknown) => (typeof v === "string" && /^[\d.]+(?:[ ,]+[\d.]+){0,7}$/.test(v) ? v : "none");

function parseShape(raw: unknown, ids: Set<string>): Shape | null {
  if (!isDict(raw)) return null;
  const s: Dict = raw;
  const n = (k: string, min = -FAR, fallback = 0) => num(s[k], min, FAR, fallback);
  const type = oneOf(s.type, TYPES, "rect");
  if (type !== s.type) return null;
  let id = typeof s.id === "string" && /^[\w-]{1,40}$/.test(s.id) ? s.id : newId();
  if (ids.has(id)) id = newId();
  ids.add(id);
  const meta = {
    id,
    opacity: num(s.opacity, 0, 1, 1),
    ...(typeof s.name === "string" ? { name: text(s.name, 80, "") } : {}),
    ...(bool(s.hidden, false) ? { hidden: true } : {}),
    ...(bool(s.locked, false) ? { locked: true } : {}),
    ...(typeof s.rotation === "number" ? { rotation: num(s.rotation, -360, 360, 0) } : {}),
  };
  const look = { ...meta, color: hex(s.color, "#0b0b0c"), width: num(s.width, 0, 1000, 1) };
  switch (type) {
    case "path":
      if (typeof s.d !== "string" || s.d.length > 500_000 || !parsePath(s.d)) return null;
      return { type, ...look, d: s.d, dash: dash(s.dash), fill: paint(s.fill), ...(s.evenodd === true ? { evenodd: true } : {}) };
    case "rect":
      return { type, ...look, x: n("x"), y: n("y"), w: n("w", 0), h: n("h", 0), rx: n("rx", 0), fill: paint(s.fill) };
    case "circle":
      return { type, ...look, cx: n("cx"), cy: n("cy"), r: n("r", 0), fill: paint(s.fill) };
    case "ellipse":
      return { type, ...look, cx: n("cx"), cy: n("cy"), rx: n("rx", 0), ry: n("ry", 0), fill: paint(s.fill) };
    case "line":
      return { type, ...look, x1: n("x1"), y1: n("y1"), x2: n("x2"), y2: n("y2"), dash: dash(s.dash) };
    case "polygon":
      return { type, ...look, cx: n("cx"), cy: n("cy"), r: n("r", 0), ...(typeof s.ry === "number" ? { ry: n("ry", 0) } : {}), sides: Math.round(num(s.sides, 3, 12, 5)), fill: paint(s.fill) };
    case "text":
      return { type, ...meta, x: n("x"), y: n("y"), content: text(s.content, 2000, ""), fontSize: num(s.fontSize, 1, 4000, 32), color: hex(s.color, "#0b0b0c"), fontWeight: oneOf(s.fontWeight, ["normal", "bold"] as const, "normal") };
  }
}

export function parseDoc(raw: unknown): Doc {
  if (!isDict(raw)) return INITIAL;
  const b = isDict(raw.board) ? raw.board : {};
  const ids = new Set<string>();
  return {
    shapes: list(raw.shapes, MAX_SHAPES, (s) => parseShape(s, ids)),
    board: { w: num(b.w, 1, MAX_BOARD, DEFAULT_BOARD.w), h: num(b.h, 1, MAX_BOARD, DEFAULT_BOARD.h) },
  };
}

export const canvasStore = createPlaygroundStore<Doc>({ key: "motionkit:svg:v1", defaults: INITIAL, parse: parseDoc });

/** - commit(next, tag?): an undo step. Quick edits with the same tag fold into one.
    - setLive(next): change the document without a step (mid-drag).
    - record(before): close a live gesture into one step. */
export function useHistory() {
  const snap = useSyncExternalStore(canvasStore.subscribe, canvasStore.getSnapshot, canvasStore.getServerSnapshot);
  return {
    doc: snap.state,
    canUndo: snap.canUndo,
    canRedo: snap.canRedo,
    fromLink: snap.fromLink,
    commit: canvasStore.set,
    setLive: canvasStore.live,
    record: canvasStore.record,
    undo: canvasStore.undo,
    redo: canvasStore.redo,
  };
}
