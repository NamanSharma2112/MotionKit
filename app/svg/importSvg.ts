/* Bring an existing SVG onto the canvas. The file is read, never inserted into
   the page: only numbers, colours and text come out, so scripts and external
   references inside it have nowhere to run. */

import { MAX_BOARD, MAX_SHAPES, type Board } from "./history";
import { mapPoints, parsePath } from "./path";
import { newId, round, scaleShape, shapeBounds, type Shape } from "./shapes";

export type Imported = { shapes: Shape[]; board: Board; notes: string[] };

type Matrix = [number, number, number, number, number, number];
type Ctx = { m: Matrix; css: Record<string, string>; opacity: number; depth: number };

const MAX_BYTES = 4_000_000;
const INHERITED = ["fill", "stroke", "stroke-width", "fill-opacity", "stroke-opacity", "fill-rule", "stroke-dasharray", "font-size", "font-weight", "text-anchor", "color", "visibility"];
const SKIPPED = new Set(["defs", "symbol", "clipPath", "mask", "marker", "pattern", "linearGradient", "radialGradient", "filter", "style", "title", "desc", "metadata", "script", "animate", "animateTransform", "animateMotion", "set"]);
const NUMBERS = /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi;

const mul = (a: Matrix, b: Matrix): Matrix => [
  a[0] * b[0] + a[2] * b[1],
  a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3],
  a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4],
  a[1] * b[4] + a[3] * b[5] + a[5],
];

export function parseTransform(src: string): Matrix {
  let m: Matrix = [1, 0, 0, 1, 0, 0];
  for (const [, fn, args] of src.matchAll(/(\w+)\s*\(([^)]*)\)/g)) {
    const v = (args.match(NUMBERS) ?? []).map(Number);
    const rad = ((v[0] ?? 0) * Math.PI) / 180;
    const [cos, sin] = [Math.cos(rad), Math.sin(rad)];
    if (fn === "matrix" && v.length === 6) m = mul(m, v as Matrix);
    else if (fn === "translate") m = mul(m, [1, 0, 0, 1, v[0] ?? 0, v[1] ?? 0]);
    else if (fn === "scale") m = mul(m, [v[0] ?? 1, 0, 0, v[1] ?? v[0] ?? 1, 0, 0]);
    else if (fn === "rotate") m = mul(mul(mul(m, [1, 0, 0, 1, v[1] ?? 0, v[2] ?? 0]), [cos, sin, -sin, cos, 0, 0]), [1, 0, 0, 1, -(v[1] ?? 0), -(v[2] ?? 0)]);
    else if (fn === "skewX") m = mul(m, [1, 0, Math.tan(rad), 1, 0, 0]);
    else if (fn === "skewY") m = mul(m, [1, Math.tan(rad), 0, 1, 0, 0]);
  }
  return m;
}

const declarations = (src: string) =>
  Object.fromEntries(
    src
      .split(";")
      .map((d) => d.split(/:(.*)/).map((x) => x.trim()))
      .filter(([k, v]) => k && v)
      .map(([k, v]) => [k, v.replace(/\s*!important$/, "")]),
  );

/** Any CSS colour as hex and alpha, by painting one pixel with it. */
let probe: CanvasRenderingContext2D | null = null;
function toHex(css: string): { hex: string; alpha: number } | null {
  if (!CSS.supports("color", css)) return null;
  probe ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  if (!probe) return null;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = css;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
  return { hex: `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`, alpha: a / 255 };
}

/** Throws an Error whose message can be shown as it is. */
export function importSvg(source: string): Imported {
  if (source.length > MAX_BYTES) throw new Error("That SVG is over 4 MB, which is too large to edit here.");
  const doc = new DOMParser().parseFromString(source, "image/svg+xml");
  const root = doc.documentElement;
  if (doc.querySelector("parsererror") || root.localName !== "svg") throw new Error("That isn’t a valid SVG. Check that the file starts with an <svg> tag and isn’t cut off.");

  const vb = (root.getAttribute("viewBox")?.match(NUMBERS) ?? []).map(Number);
  const size = (k: string) => {
    const v = root.getAttribute(k);
    return v && !v.includes("%") ? parseFloat(v) : NaN;
  };
  const view = vb.length === 4 && vb[2] > 0 && vb[3] > 0 ? vb : [0, 0, size("width") || 300, size("height") || 150];
  const shrink = Math.min(1, MAX_BOARD / Math.max(view[2], view[3]));
  const board = { w: Math.max(1, round(view[2] * shrink)), h: Math.max(1, round(view[3] * shrink)) };

  // Class rules, which is how Illustrator and Figma often write their colours.
  const classes = new Map<string, Record<string, string>>();
  for (const el of doc.querySelectorAll("style"))
    for (const [, selectors, body] of (el.textContent ?? "").replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g))
      for (const sel of selectors.split(",")) {
        const name = /^\s*\.([\w-]+)\s*$/.exec(sel)?.[1];
        if (name) classes.set(name, { ...classes.get(name), ...declarations(body) });
      }

  const shapes: Shape[] = [];
  const dropped = new Map<string, number>();
  let gradients = 0;
  const drop = (what: string) => dropped.set(what, (dropped.get(what) ?? 0) + 1);

  const paint = (css: Record<string, string>, key: "fill" | "stroke"): { hex: string; alpha: number } | null => {
    let v = css[key] ?? (key === "fill" ? "#000" : "none");
    const ref = /^url\(\s*["']?#([^"')]+)["']?\s*\)/.exec(v);
    if (ref) {
      const stops = doc.getElementById(ref[1])?.querySelectorAll("stop");
      const stop = stops?.[Math.floor((stops.length - 1) / 2)];
      if (!stop) return null;
      gradients++;
      v = declarations(stop.getAttribute("style") ?? "")["stop-color"] ?? stop.getAttribute("stop-color") ?? "#000";
    }
    if (v === "none" || v === "transparent") return null;
    if (/^currentcolor$/i.test(v)) v = css.color && !/^currentcolor$/i.test(css.color) ? css.color : "#0b0b0c";
    const c = toHex(v);
    const alpha = parseFloat(css[`${key}-opacity`] ?? "1");
    return c && c.alpha * alpha > 0 ? { hex: c.hex, alpha: c.alpha * (Number.isFinite(alpha) ? alpha : 1) } : null;
  };

  const walk = (el: Element, parent: Ctx) => {
    const tag = el.localName;
    if (shapes.length >= MAX_SHAPES) return drop("shape past the limit");
    if (SKIPPED.has(tag) || parent.depth > 40) return;
    const own: Record<string, string> = {};
    for (const a of el.attributes) own[a.name] = a.value;
    for (const c of el.classList) Object.assign(own, classes.get(c));
    Object.assign(own, declarations(el.getAttribute("style") ?? ""));
    if (own.display === "none") return;
    const css = { ...parent.css };
    for (const k of INHERITED) if (own[k] !== undefined && own[k] !== "inherit") css[k] = own[k];
    const alpha = parseFloat(own.opacity ?? "1");
    const ctx: Ctx = {
      m: el.getAttribute("transform") ? mul(parent.m, parseTransform(el.getAttribute("transform")!)) : parent.m,
      css,
      opacity: parent.opacity * (Number.isFinite(alpha) ? Math.min(1, Math.max(0, alpha)) : 1),
      depth: parent.depth + 1,
    };
    const len = (k: string, base = view[2]) => {
      const v = own[k];
      const n = parseFloat(v ?? "");
      return Number.isFinite(n) ? (v.trim().endsWith("%") ? (n / 100) * base : n) : 0;
    };
    if (tag === "svg" || tag === "g" || tag === "a" || tag === "switch") {
      if (own.filter) drop("filter");
      if (own.mask || own["clip-path"]) drop("mask or clip");
      for (const child of el.children) walk(child, ctx);
      return;
    }
    if (tag === "use") {
      const target = doc.getElementById((own.href ?? own["xlink:href"] ?? "").replace(/^#/, ""));
      if (!target || target.contains(el)) return;
      const at = { ...ctx, m: mul(ctx.m, [1, 0, 0, 1, len("x"), len("y", view[3])]) };
      if (target.localName === "symbol") for (const child of target.children) walk(child, at);
      else walk(target, at);
      return;
    }
    if (css.visibility === "hidden") return;

    const fill = paint(css, "fill");
    const stroke = paint(css, "stroke");
    const [a, b, c, d, e, f] = ctx.m;
    const scale = Math.sqrt(Math.abs(a * d - b * c)) || 1;
    const id = el.id ? { name: el.id.slice(0, 80) } : {};

    if (tag === "text") {
      const content = (el.textContent ?? "").replace(/\s+/g, " ").trim();
      if (!content || !fill) return;
      const first = el.querySelector("tspan[x]");
      const at = (k: string) => parseFloat(own[k] ?? first?.getAttribute(k) ?? "0") || 0;
      const weight = css["font-weight"] ?? "";
      const t: Shape = {
        type: "text",
        id: newId(),
        ...id,
        x: round(a * at("x") + c * at("y") + e),
        y: round(b * at("x") + d * at("y") + f),
        content,
        fontSize: Math.max(1, round((parseFloat(css["font-size"] ?? "16") || 16) * scale)),
        color: fill.hex,
        fontWeight: weight === "bold" || Number(weight) >= 600 ? "bold" : "normal",
        opacity: round(ctx.opacity * fill.alpha),
        rotation: round((Math.atan2(b, a) * 180) / Math.PI) || undefined,
      };
      const shift = css["text-anchor"] === "middle" ? 0.5 : css["text-anchor"] === "end" ? 1 : 0;
      shapes.push(shift ? { ...t, x: round(t.x - shapeBounds(t).w * shift) } : t);
      return;
    }

    // Strokes need a colour even when absent, so width 0 stands for "no stroke".
    const alphas = [fill?.alpha, stroke?.alpha].filter((v): v is number => v !== undefined);
    if (!alphas.length) return;
    const dashes = (css["stroke-dasharray"]?.match(NUMBERS) ?? []).slice(0, 8).map(Number);
    const strokeWidth = parseFloat(css["stroke-width"] ?? "1");
    const look = {
      id: newId(),
      ...id,
      color: stroke?.hex ?? fill!.hex,
      width: stroke ? round((Number.isFinite(strokeWidth) ? strokeWidth : 1) * scale) : 0,
      opacity: round(ctx.opacity * Math.max(...alphas)),
    };
    const fillHex = fill?.hex ?? "none";
    const dash = dashes.length && dashes.some((v) => v > 0) ? dashes.map((v) => round(Math.abs(v) * scale)).join(" ") : "none";

    let shape: Shape | null = null;
    let path: string | null = null;
    const [x, y, w, h] = [len("x"), len("y", view[3]), len("width"), len("height", view[3])];
    const [cx, cy] = [len("cx"), len("cy", view[3])];
    if (tag === "rect" && w > 0 && h > 0) {
      const rx = Math.min(len("rx") || len("ry"), w / 2, h / 2);
      shape = { type: "rect", ...look, x, y, w, h, rx, fill: fillHex };
      path = rx
        ? `M${x + rx} ${y}H${x + w - rx}A${rx} ${rx} 0 0 1 ${x + w} ${y + rx}V${y + h - rx}A${rx} ${rx} 0 0 1 ${x + w - rx} ${y + h}H${x + rx}A${rx} ${rx} 0 0 1 ${x} ${y + h - rx}V${y + rx}A${rx} ${rx} 0 0 1 ${x + rx} ${y}Z`
        : `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
    } else if (tag === "circle" || tag === "ellipse") {
      const rx = tag === "circle" ? len("r") : len("rx");
      const ry = tag === "circle" ? rx : len("ry");
      if (rx <= 0 || ry <= 0) return;
      shape = tag === "circle" ? { type: "circle", ...look, cx, cy, r: rx, fill: fillHex } : { type: "ellipse", ...look, cx, cy, rx, ry, fill: fillHex };
      path = `M${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}Z`;
    } else if (tag === "line") {
      if (!stroke) return;
      const p = [len("x1"), len("y1", view[3]), len("x2"), len("y2", view[3])];
      shape = { type: "line", ...look, x1: p[0], y1: p[1], x2: p[2], y2: p[3], dash };
      path = `M${p[0]} ${p[1]}L${p[2]} ${p[3]}`;
    } else if (tag === "polyline" || tag === "polygon") {
      const pts = (own.points?.match(NUMBERS) ?? []).map(Number);
      if (pts.length < 4) return;
      path = `M${pts.slice(0, pts.length - (pts.length % 2)).join(" ")}${tag === "polygon" ? "Z" : ""}`;
    } else if (tag === "path") {
      path = own.d ?? null;
      if (path && !parsePath(path)) return drop("unreadable path");
    } else return drop(tag === "image" ? "embedded image" : tag);
    if (!path) return;

    // A plain move or even scale keeps rectangles and circles editable as such.
    if (shape && Math.abs(b) < 1e-9 && Math.abs(c) < 1e-9 && a > 0 && Math.abs(a - d) < 1e-6) {
      const s = scaleShape(shape, { x: 0, y: 0 }, a, a, { x: e, y: f });
      shapes.push(s.type === "rect" ? { ...s, rx: round(s.rx * a) } : s);
      return;
    }
    shapes.push({
      type: "path",
      name: "Path",
      ...look,
      d: mapPoints(path, (px, py) => [a * px + c * py + e, b * px + d * py + f]),
      dash,
      fill: tag === "line" ? "none" : fillHex,
      ...(css["fill-rule"] === "evenodd" ? { evenodd: true } : {}),
    });
  };

  walk(root, { m: [shrink, 0, 0, shrink, -view[0] * shrink, -view[1] * shrink], css: {}, opacity: 1, depth: 0 });
  if (!shapes.length) throw new Error("There are no shapes in that SVG this editor can use.");
  const notes = [...dropped].map(([what, n]) => `${n} ${what}${n > 1 ? "s" : ""} left out`);
  if (gradients) notes.push(`${gradients} gradient${gradients > 1 ? "s" : ""} flattened to one colour`);
  return { shapes, board, notes };
}

