/* Image → SVG converters for the "Image to SVG" and "ASCII pattern" modes.
   The image is sampled on a small canvas; everything after that is plain maths
   on the pixels. Output uses 10 units per sampled cell and one <path> per
   colour, so files stay small enough to ship. */

import { simplify, type XY } from "./path";

export type VecStyle = "trace" | "pixel" | "halftone" | "triangle";
export type AsciiFilter = "none" | "grayscale" | "sepia" | "blur" | "invert";
export type Pixels = { data: Uint8ClampedArray; w: number; h: number };
export type Layer = { fill: string; d: string; opacity?: number; seam?: number };
export type VecOptions = { style: VecStyle; colors: number; smooth: number; detail: number };

export const CELL = 10;
const ASCII_CHARS = ["@", "#", "S", "%", "?", "*", "+", ";", ":", ",", "."];
const f = (n: number) => String(Math.round(n * 10) / 10 + 0);

/** Sample with the longer side at `resolution`, keeping the image's shape. */
export function sampleImage(img: HTMLImageElement, resolution: number, cellAspect = 1): Pixels | null {
  const ratio = img.naturalWidth / img.naturalHeight || 1;
  const w = Math.max(1, Math.round(ratio >= 1 ? resolution : resolution * ratio));
  const h = Math.max(1, Math.round((w / ratio) * cellAspect));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h);
  return { data: ctx.getImageData(0, 0, w, h).data, w, h };
}

/** Reduce to at most `k` colours (k-means). Returns a palette index per pixel, -1 where transparent. */
export function quantize({ data, w, h }: Pixels, k: number): { index: Int16Array; palette: string[] } {
  const n = w * h;
  const index = new Int16Array(n).fill(-1);
  const solid: number[] = [];
  for (let i = 0; i < n; i++) if (data[i * 4 + 3] >= 128) solid.push(i);
  if (!solid.length) return { index, palette: [] };
  const apart = (i: number, m: number[]) => 2 * (data[i * 4] - m[0]) ** 2 + 4 * (data[i * 4 + 1] - m[1]) ** 2 + 3 * (data[i * 4 + 2] - m[2]) ** 2;
  // Start from the darkest pixel, then keep adding the colour least like those already
  // picked. A small black word on a big logo keeps its own colour, and runs repeat exactly.
  const at = (i: number) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
  let means = [at(solid.reduce((a, b) => (apart(b, [0, 0, 0]) < apart(a, [0, 0, 0]) ? b : a)))];
  const nearest = new Float64Array(n).fill(Infinity);
  while (means.length < k) {
    let far = solid[0];
    for (const i of solid) {
      nearest[i] = Math.min(nearest[i], apart(i, means[means.length - 1]));
      if (nearest[i] > nearest[far]) far = i;
    }
    if (nearest[far] === 0) break;
    means.push(at(far));
  }
  for (let round = 0; round < 10; round++) {
    const sums = means.map(() => [0, 0, 0, 0]);
    for (const i of solid) {
      let best = 0;
      let bestD = Infinity;
      for (let j = 0; j < means.length; j++) {
        const dist = apart(i, means[j]);
        if (dist < bestD) {
          bestD = dist;
          best = j;
        }
      }
      index[i] = best;
      const s = sums[best];
      s[0] += data[i * 4];
      s[1] += data[i * 4 + 1];
      s[2] += data[i * 4 + 2];
      s[3]++;
    }
    means = means.map((m, j) => (sums[j][3] ? sums[j].slice(0, 3).map((v) => v / sums[j][3]) : m));
  }
  const palette = means.map((m) => `#${m.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`);
  // Two means can settle on one colour; fold them together.
  const first = palette.map((c) => palette.indexOf(c));
  for (const i of solid) index[i] = first[index[i]];
  return { index, palette };
}

/** Outlines of every region where `inside` holds, as closed loops on the cell grid. */
export function traceLoops(inside: (x: number, y: number) => boolean, w: number, h: number): XY[][] {
  const W = w + 1;
  const edges = new Map<number, number[]>(); // start corner → end corners, interior on the right
  const add = (x0: number, y0: number, x1: number, y1: number) => {
    const key = y0 * W + x0;
    const to = y1 * W + x1;
    const at = edges.get(key);
    if (at) at.push(to);
    else edges.set(key, [to]);
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue;
      if (y === 0 || !inside(x, y - 1)) add(x, y, x + 1, y);
      if (x === w - 1 || !inside(x + 1, y)) add(x + 1, y, x + 1, y + 1);
      if (y === h - 1 || !inside(x, y + 1)) add(x + 1, y + 1, x, y + 1);
      if (x === 0 || !inside(x - 1, y)) add(x, y + 1, x, y);
    }
  const loops: XY[][] = [];
  for (const [start] of edges) {
    while (edges.get(start)?.length) {
      const loop: XY[] = [];
      let at = start;
      let dir: XY = [0, 0];
      do {
        const outs = edges.get(at)!;
        const [x, y] = [at % W, Math.floor(at / W)];
        // Where two regions touch at a corner, turning right keeps them apart.
        let pick = 0;
        if (outs.length > 1) pick = Math.max(0, outs.findIndex((o) => (o % W) - x === -dir[1] && Math.floor(o / W) - y === dir[0]));
        const [next] = outs.splice(pick, 1);
        const step: XY = [(next % W) - x, Math.floor(next / W) - y];
        if (step[0] !== dir[0] || step[1] !== dir[1]) loop.push([x, y]);
        dir = step;
        at = next;
      } while (at !== start);
      loops.push(loop);
    }
  }
  return loops;
}

/** Clean the labels before tracing: edge blends first, then specks. */
export function tidyLabels(index: Int16Array, w: number, h: number, minArea: number) {
  // Where two colours meet, the anti-aliased pixel between them often lands on a third.
  // A real thin line has the same colour on both sides, so it is left alone.
  for (let pass = 0; pass < 2; pass++) {
    const was = index.slice();
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const c = was[i];
        if (c < 0) continue;
        for (const [a, b] of [
          [x > 0 ? was[i - 1] : c, x < w - 1 ? was[i + 1] : c],
          [y > 0 ? was[i - w] : c, y < h - 1 ? was[i + w] : c],
        ])
          if (a !== b && a !== c && b !== c && a >= 0 && b >= 0) index[i] = Math.max(a, b);
      }
  }
  // Areas under `minArea` join whichever colour surrounds them most.
  const seen = new Uint8Array(w * h);
  for (let start = 0; start < index.length; start++) {
    const c = index[start];
    if (seen[start] || c < 0) continue;
    const cells = [start];
    const around = new Map<number, number>();
    seen[start] = 1;
    for (let q = 0; q < cells.length; q++) {
      const i = cells[q];
      const x = i % w;
      for (const nb of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (nb < 0 || nb >= index.length) continue;
        if (index[nb] !== c) around.set(index[nb], (around.get(index[nb]) ?? 0) + 1);
        else if (!seen[nb]) {
          seen[nb] = 1;
          cells.push(nb);
        }
      }
    }
    if (cells.length >= minArea || !around.size) continue;
    const into = [...around].sort((a, b) => b[1] - a[1])[0][0];
    for (const i of cells) index[i] = into;
  }
}

const area = (p: XY[]) => Math.abs(p.reduce((a, [x, y], i) => a + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0) / 2);

/** Turn a stair-stepped loop into a smooth one. It relaxes the midpoints of the
    cell edges, which gives both neighbours of a border the same line. */
function smoothLoop(loop: XY[], w: number, h: number, amount: number): string {
  const edge = ([x, y]: XY) => x === 0 || y === 0 || x === w || y === h;
  const corner = ([x, y]: XY) => (x === 0 || x === w) && (y === 0 || y === h);
  let pts: XY[] = [];
  const fixed: boolean[] = [];
  const push = (p: XY) => {
    pts.push(p);
    fixed.push(edge(p));
  };
  loop.forEach((a, i) => {
    const b = loop[(i + 1) % loop.length];
    const len = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
    if (edge(a)) push(a);
    for (let k = 0; k < len; k++) push([a[0] + ((b[0] - a[0]) * (k + 0.5)) / len, a[1] + ((b[1] - a[1]) * (k + 0.5)) / len]);
  });
  const n = pts.length;
  for (let pass = Math.round(amount / 12); pass > 0; pass--)
    pts = pts.map((p, i) => {
      if (fixed[i]) return p;
      const [a, b] = [pts[(i + n - 1) % n], pts[(i + 1) % n]];
      return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4];
    });
  const slim = simplify([...pts, pts[0]], 0.12).slice(0, -1);
  if (slim.length < 3) return "";
  const pt = (p: XY) => `${f(p[0] * CELL)} ${f(p[1] * CELL)}`;
  const toward = (a: XY, b: XY): XY => {
    const t = Math.min(0.5, 3 / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1));
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  return `${slim
    .map((cur, i) => {
      const cmd = i ? "L" : "M";
      if (corner(cur)) return `${cmd}${pt(cur)}`;
      return `${cmd}${pt(toward(cur, slim[(i + slim.length - 1) % slim.length]))}Q${pt(cur)} ${pt(toward(cur, slim[(i + 1) % slim.length]))}`;
    })
    .join("")}Z`;
}

function traceStyle(px: Pixels, { colors, smooth, detail }: VecOptions): Layer[] {
  const { w, h } = px;
  const { index, palette } = quantize(px, colors);
  tidyLabels(index, w, h, 1 + ((100 - detail) / 100) ** 2 * 60);
  const raw = (loop: XY[]) => `M${loop.map((p) => `${p[0] * CELL} ${p[1] * CELL}`).join("L")}Z`;
  return palette
    .map((fill, k) => {
      const loops = traceLoops((x, y) => index[y * w + x] === k, w, h);
      return { fill, d: loops.map((l) => (smooth > 0 ? smoothLoop(l, w, h, smooth) : raw(l))).join(""), size: loops.reduce((a, l) => a + area(l), 0) };
    })
    .filter((l) => l.d)
    .sort((a, b) => b.size - a.size)
    // A hairline in the same colour closes the seams between neighbours.
    .map(({ fill, d }) => ({ fill, d, seam: 8 }));
}

function pixelStyle({ index, palette }: ReturnType<typeof quantize>, w: number, h: number): Layer[] {
  const out = palette.map(() => "");
  const used = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = index[y * w + x];
      if (c < 0 || used[y * w + x]) continue;
      let rw = 1;
      while (x + rw < w && index[y * w + x + rw] === c && !used[y * w + x + rw]) rw++;
      let rh = 1;
      grow: while (y + rh < h) {
        for (let i = 0; i < rw; i++) if (index[(y + rh) * w + x + i] !== c || used[(y + rh) * w + x + i]) break grow;
        rh++;
      }
      for (let j = 0; j < rh; j++) used.fill(1, (y + j) * w + x, (y + j) * w + x + rw);
      out[c] += `M${x * CELL} ${y * CELL}h${rw * CELL}v${rh * CELL}h-${rw * CELL}z`;
    }
  return out.map((d, i) => ({ fill: palette[i], d })).filter((l) => l.d);
}

/** Redraw the pixels as vector shapes, one layer per colour. */
export function vectorize(px: Pixels, options: VecOptions): Layer[] {
  if (options.style === "trace") return traceStyle(px, options);
  const { w, h, data } = px;
  const q = quantize(px, options.colors);
  if (options.style === "pixel") return pixelStyle(q, w, h);
  const main = q.palette.map(() => "");
  const soft = q.palette.map(() => "");
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const c = q.index[i];
      if (c < 0) continue;
      const [X, Y] = [x * CELL, y * CELL];
      if (options.style === "halftone") {
        const light = (data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114) / 255;
        const r = (1 - light) * CELL * 0.6;
        if (r > 0.5) main[c] += `M${f(X + 5 - r)} ${Y + 5}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0z`;
      } else if ((x + y) % 2 === 0) {
        main[c] += `M${X} ${Y}h${CELL}l-${CELL} ${CELL}z`;
        soft[c] += `M${X + CELL} ${Y}v${CELL}h-${CELL}z`;
      } else {
        main[c] += `M${X} ${Y}l${CELL} ${CELL}h-${CELL}z`;
        soft[c] += `M${X} ${Y}h${CELL}v${CELL}z`;
      }
    }
  return [...main.map((d, i) => ({ fill: q.palette[i], d })), ...soft.map((d, i) => ({ fill: q.palette[i], d, opacity: 0.8 }))].filter((l) => l.d);
}

export const layersToSvg = (layers: Layer[], jsx: boolean, crisp: boolean) =>
  layers
    .map((l) => {
      const seam = l.seam ? ` stroke="${l.fill}" ${jsx ? "strokeWidth" : "stroke-width"}="${l.seam}" ${jsx ? "strokeLinejoin" : "stroke-linejoin"}="round"` : "";
      const edges = crisp ? ` ${jsx ? "shapeRendering" : "shape-rendering"}="crispEdges"` : "";
      return `<path fill="${l.fill}"${l.opacity ? ` opacity="${l.opacity}"` : ""}${seam}${edges} d="${l.d}" />`;
    })
    .join("\n");

/** One line of characters per row. Interior gaps are kept, trailing ones dropped. */
export function pixelsToAscii({ data, w, h }: Pixels, invert: boolean): string[] {
  return Array.from({ length: h }, (_, y) => {
    let row = "";
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const light = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
      const tone = invert ? 1 - light : light;
      row += data[i + 3] < 128 || tone > 0.97 ? " " : ASCII_CHARS[Math.round(tone * (ASCII_CHARS.length - 1))];
    }
    return row.trimEnd();
  });
}

/** One <text> per row; textLength pins the grid whatever font the viewer has. */
export const asciiToSvg = (rows: string[]) =>
  rows
    .map((row, y) => {
      const body = row.trimStart();
      if (!body) return "";
      const x = row.length - body.length;
      // Non-breaking spaces survive SVG and JSX whitespace collapsing.
      return `<text x="${x * 6}" y="${y * 10 + 8}" textLength="${body.length * 6}">${body.replace(/ /g, "\u00a0")}</text>`;
    })
    .filter(Boolean)
    .join("\n");

export const ASCII_FILTER_DEFS: Record<Exclude<AsciiFilter, "none">, string> = {
  grayscale: `<feColorMatrix type="matrix" values="0.333 0.333 0.333 0 0  0.333 0.333 0.333 0 0  0.333 0.333 0.333 0 0  0 0 0 1 0"/>`,
  sepia: `<feColorMatrix type="matrix" values="0.393 0.769 0.189 0 0  0.349 0.686 0.168 0 0  0.272 0.534 0.131 0 0  0 0 0 1 0"/>`,
  blur: `<feGaussianBlur stdDeviation="4"/>`,
  invert: `<feComponentTransfer><feFuncR type="table" tableValues="1 0"/><feFuncG type="table" tableValues="1 0"/><feFuncB type="table" tableValues="1 0"/></feComponentTransfer>`,
};
