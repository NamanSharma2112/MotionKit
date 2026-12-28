/* Editable backgrounds: the document behind the playground, turning it into a
   `Bg`, reading presets back into the editors, and the export formats. */

import { hexToRgb, luminance, randomPalette } from "../lib/playground/color";
import { hex, isDict, list, num, oneOf } from "../lib/playground/validate";
import { bgToCss, bgToStyle, bgToTailwind, grainLayer, gradientPresets, gridPresets, type Bg, type Preset } from "./presets";

export type Kind = "gradient" | "mesh" | "grid";
export type GradType = "linear" | "radial" | "conic";
export type Blend = "srgb" | "oklab" | "oklch";
export type GridPattern = "dot" | "line" | "cross" | "diagonal" | "checker";
export type Fade = "none" | "center" | "bottom" | "top";

export type Stop = { id: number; color: string; position: number };
export type Spot = { id: number; x: number; y: number; color: string; size: number };

export type Gradient = { type: GradType; angle: number; x: number; y: number; blend: Blend; stops: Stop[] };
export type Mesh = { base: string; spots: Spot[] };
export type Grid = { pattern: GridPattern; cell: number; width: number; color: string; opacity: number; bg: string; fade: Fade };

export type Doc = {
  kind: Kind;
  /** Preset shown for the current kind, or null when the editor is in charge. */
  preset: string | null;
  gradient: Gradient;
  mesh: Mesh;
  grid: Grid;
  grain: number; // %, 0 is off
  drift: number; // seconds per pass, 0 is off
};

export const MAX_STOPS = 8;
export const MAX_SPOTS = 8;

export const PRESETS: Record<Kind, Preset[]> = {
  gradient: gradientPresets.filter((p) => p.group === "Linear" || p.id === "holo"),
  mesh: gradientPresets.filter((p) => p.group !== "Linear" && p.id !== "holo"),
  grid: gridPresets,
};

export const DEFAULT_DOC: Doc = {
  kind: "mesh",
  preset: "mesh-pastel",
  gradient: {
    type: "linear",
    angle: 135,
    x: 50,
    y: 50,
    blend: "srgb",
    stops: [
      { id: 1, color: "#6366f1", position: 0 },
      { id: 2, color: "#a855f7", position: 50 },
      { id: 3, color: "#ec4899", position: 100 },
    ],
  },
  mesh: {
    base: "#ffffff",
    spots: [
      { id: 1, x: 0, y: 0, color: "#c7d2fe", size: 55 },
      { id: 2, x: 100, y: 0, color: "#fbcfe8", size: 55 },
      { id: 3, x: 100, y: 100, color: "#bae6fd", size: 55 },
      { id: 4, x: 0, y: 100, color: "#fde68a", size: 55 },
    ],
  },
  grid: { pattern: "dot", cell: 24, width: 1, color: "#6b7280", opacity: 30, bg: "#0e0e10", fade: "none" },
  grain: 0,
  drift: 0,
};

/* ── model to Bg ────────────────────────────────── */
const alphaHex = (pct: number) =>
  Math.round(pct * 2.55)
    .toString(16)
    .padStart(2, "0");

export function gradientToBg(g: Gradient): Bg {
  const stops = [...g.stops].sort((a, b) => a.position - b.position).map((s) => `${s.color} ${s.position}%`);
  const space = g.blend === "srgb" ? "" : ` in ${g.blend}`;
  const at = g.x === 50 && g.y === 50 ? "" : ` at ${g.x}% ${g.y}%`;
  const head = g.type === "linear" ? `${g.angle}deg` : g.type === "radial" ? `circle${at}` : `from ${g.angle}deg${at}`;
  return { layers: [{ image: `${g.type}-gradient(${head}${space}, ${stops.join(", ")})` }] };
}

export const meshToBg = (m: Mesh): Bg => ({
  color: m.base,
  layers: m.spots.map((s) => ({ image: `radial-gradient(at ${s.x}% ${s.y}%, ${s.color} 0px, transparent ${s.size}%)` })),
});

export function gridToBg(g: Grid): Bg {
  const c = g.color + alphaHex(g.opacity);
  const w = g.width;
  const size = `${g.cell}px ${g.cell}px`;
  const lines = `linear-gradient(to right, ${c} ${w}px, transparent ${w}px), linear-gradient(to bottom, ${c} ${w}px, transparent ${w}px)`;
  const pattern: Bg["layers"] = {
    dot: [{ image: `radial-gradient(circle, ${c} ${w}px, transparent ${w}px)`, size }],
    line: [{ image: lines, size }],
    cross: [{ image: `radial-gradient(circle, ${c} ${w + 1}px, transparent ${w + 1}px)`, size, position: `${g.cell / 2 + w / 2}px ${g.cell / 2 + w / 2}px` }, { image: lines, size }],
    diagonal: [{ image: `repeating-linear-gradient(45deg, ${c} 0 ${w}px, transparent ${w}px ${g.cell / 2}px)` }],
    checker: [{ image: `conic-gradient(${c} 25%, transparent 0 50%, ${c} 0 75%, transparent 0)`, size: `${g.cell * 2}px ${g.cell * 2}px` }],
  }[g.pattern];
  const fade = {
    none: null,
    center: `radial-gradient(ellipse at center, transparent 25%, ${g.bg} 80%)`,
    bottom: `linear-gradient(to bottom, transparent 30%, ${g.bg})`,
    top: `linear-gradient(to top, transparent 30%, ${g.bg})`,
  }[g.fade];
  return { color: g.bg, layers: [...(fade ? [{ image: fade, size: "100% 100%" }] : []), ...pattern] };
}

export const presetOf = (doc: Doc): Preset | null => (doc.preset ? (PRESETS[doc.kind].find((p) => p.id === doc.preset) ?? null) : null);

/** The background without grain or drift. */
export function baseBg(doc: Doc): Bg {
  const preset = presetOf(doc);
  if (preset) return preset.bg;
  return doc.kind === "gradient" ? gradientToBg(doc.gradient) : doc.kind === "mesh" ? meshToBg(doc.mesh) : gridToBg(doc.grid);
}

export function docToBg(doc: Doc): Bg {
  const base = baseBg(doc);
  const layers = canDrift(doc) && doc.drift ? base.layers.map((l) => ({ ...l, size: "200% 200%" })) : base.layers;
  return { ...base, layers: [...(doc.grain ? [grainLayer(doc.grain / 100)] : []), ...layers] };
}

export const canDrift = (doc: Doc) => doc.kind !== "grid";

/** Grain stays put while the colours drift, so it needs its own position entry. */
export const driftPositions = (doc: Doc): [from: string, to: string] => {
  const colours = splitCount(baseBg(doc));
  const at = (p: string) => [...(doc.grain ? ["0 0"] : []), ...Array<string>(colours).fill(p)].join(", ");
  return [at("0% 0%"), at("100% 100%")];
};

/** How many CSS images a Bg paints once its layers are flattened. */
const splitCount = (bg: Bg) => bg.layers.reduce((n, l) => n + (l.image.match(/(?:repeating-)?(?:linear|radial|conic)-gradient\(|url\(/g)?.length ?? 0), 0);

/* ── presets into editors ───────────────────────── */
const STOP = /(#[0-9a-f]{3,8})(?:\s+(\d+(?:\.\d+)?)%)?/gi;

/** Read a preset into an editor, or null when it uses something the editor cannot express. */
export function customize(doc: Doc): Doc | null {
  const preset = presetOf(doc);
  if (!preset) return null;
  if (doc.kind === "gradient") {
    const m = /^(linear|conic)-gradient\((?:from )?(\d+)deg(?: at 50% 50%)?, (.+)\)$/.exec(preset.bg.layers[0].image);
    if (!m) return null;
    const colors = [...m[3].matchAll(STOP)];
    if (colors.length < 2 || colors.length > MAX_STOPS) return null;
    const stops = colors.map((c, i) => ({ id: i + 1, color: hex(c[1], "#000000"), position: c[2] ? +c[2] : Math.round((i / (colors.length - 1)) * 100) }));
    return { ...doc, preset: null, gradient: { ...DEFAULT_DOC.gradient, type: m[1] as GradType, angle: +m[2], stops } };
  }
  if (doc.kind === "mesh") {
    const spots: Spot[] = [];
    for (const l of preset.bg.layers) {
      const m = /^radial-gradient\(at (-?\d+)% (-?\d+)%, (#[0-9a-f]{6}) 0px, transparent (\d+)%\)$/i.exec(l.image);
      if (!m) return null;
      spots.push({ id: spots.length + 1, x: +m[1], y: +m[2], color: m[3].toLowerCase(), size: +m[4] });
    }
    return spots.length ? { ...doc, preset: null, mesh: { base: preset.bg.color ?? "#ffffff", spots } } : null;
  }
  return null;
}

export function randomDoc(doc: Doc, rand: () => number = Math.random): Doc {
  const between = (a: number, b: number) => Math.round(a + rand() * (b - a));
  const next = { ...doc, preset: null };
  if (doc.kind === "gradient") {
    const colors = randomPalette(between(2, 4), rand);
    return {
      ...next,
      gradient: { ...doc.gradient, angle: between(0, 23) * 15, stops: colors.map((color, i) => ({ id: i + 1, color, position: Math.round((i / (colors.length - 1)) * 100) })) },
    };
  }
  if (doc.kind === "mesh") {
    const colors = randomPalette(between(3, 5), rand);
    const base = rand() < 0.5 ? "#ffffff" : "#0b1020";
    // Spread the spots over the corners first so the canvas never ends up lopsided.
    const corners = [[10, 10], [90, 15], [85, 90], [15, 85], [50, 50]];
    return {
      ...next,
      mesh: { base, spots: colors.map((color, i) => ({ id: i + 1, color, x: Math.min(100, Math.max(0, corners[i][0] + between(-15, 15))), y: Math.min(100, Math.max(0, corners[i][1] + between(-15, 15))), size: between(40, 65) })) },
    };
  }
  const patterns: GridPattern[] = ["dot", "line", "cross", "diagonal", "checker"];
  const dark = rand() < 0.5;
  return {
    ...next,
    grid: { pattern: patterns[between(0, 4)], cell: between(6, 24) * 2, width: between(1, 2), color: randomPalette(1, rand)[0], opacity: between(15, 55), bg: dark ? "#0e0e10" : "#ffffff", fade: (["none", "center", "bottom"] as const)[between(0, 2)] },
  };
}

/* ── exports ────────────────────────────────────── */
export function buildCss(doc: Doc): string {
  const css = bgToCss(docToBg(doc), { selector: ".background", noteTransparent: doc.kind === "grid" });
  if (!doc.drift || !canDrift(doc)) return css;
  const [from, to] = driftPositions(doc);
  return `${css.replace(/\n}$/, `\n  animation: drift ${doc.drift}s ease-in-out infinite alternate;\n}`)}

@keyframes drift {
  from {
    background-position: ${from};
  }
  to {
    background-position: ${to};
  }
}

@media (prefers-reduced-motion: reduce) {
  .background {
    animation: none;
  }
}`;
}

export function buildTailwind(doc: Doc): string {
  const markup = bgToTailwind(docToBg(doc));
  if (!doc.drift || !canDrift(doc)) return markup;
  const [from, to] = driftPositions(doc);
  return `${markup.replace('" />', ` animate-[drift_${doc.drift}s_ease-in-out_infinite_alternate] motion-reduce:animate-none" />`)}

/* Add to your global CSS */
@keyframes drift {
  from { background-position: ${from}; }
  to { background-position: ${to}; }
}`;
}

export function buildReact(doc: Doc): string {
  const drift = doc.drift > 0 && canDrift(doc);
  const style = Object.entries(bgToStyle(docToBg(doc))).filter(([k, v]) => v !== undefined && !(k === "backgroundColor" && v === "transparent"));
  const [from, to] = driftPositions(doc);
  return `import type { ReactNode } from "react";

const background = {
${style.map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join("\n")}
};
${
  drift
    ? `
const drift = \`
.background-drift { animation: background-drift ${doc.drift}s ease-in-out infinite alternate; }
@keyframes background-drift { from { background-position: ${from}; } to { background-position: ${to}; } }
@media (prefers-reduced-motion: reduce) { .background-drift { animation: none; } }
\`;
`
    : ""
}
export default function Background({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return (
    <div className={${drift ? "`background-drift ${className}`" : "className"}} style={background}>
${drift ? "      <style>{drift}</style>\n" : ""}      {children}
    </div>
  );
}
`;
}

const escapeXml = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** The background as an image source, by painting a <div> inside an SVG. The
    browser does the CSS, so the picture matches the preview exactly. */
export function bgToImageUrl(bg: Bg, width: number, height: number, fallback = "transparent"): string {
  const style = Object.entries(bgToStyle(bg, fallback))
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}:${v}`)
    .join(";");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${width}px;height:${height}px;${escapeXml(style)}"></div></foreignObject></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Lowest contrast between a text colour and any sampled pixel. */
export function worstContrast(pixels: ArrayLike<number>, text: string): number {
  const t = luminance(text);
  let worst = 21;
  for (let i = 0; i < pixels.length; i += 4) {
    const lin = [0, 1, 2].map((k) => {
      const c = pixels[i + k] / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    const l = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
    worst = Math.min(worst, (Math.max(l, t) + 0.05) / (Math.min(l, t) + 0.05));
  }
  return worst;
}

/** Colour halfway between a stop's neighbours, for newly added stops. */
export function colorAt(stops: Stop[], position: number): string {
  const sorted = [...stops].sort((a, b) => a.position - b.position);
  const right = sorted.findIndex((s) => s.position >= position);
  if (right === 0) return sorted[0].color;
  if (right < 0) return sorted[sorted.length - 1].color;
  const [a, b] = [sorted[right - 1], sorted[right]];
  const t = (position - a.position) / Math.max(1, b.position - a.position);
  const [ca, cb] = [hexToRgb(a.color), hexToRgb(b.color)];
  return `#${ca.map((v, i) => Math.round(v + (cb[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

/* ── restoring ──────────────────────────────────── */
export function parseDoc(raw: unknown): Doc {
  if (!isDict(raw)) return DEFAULT_DOC;
  const d = DEFAULT_DOC;
  const g = isDict(raw.gradient) ? raw.gradient : {};
  const m = isDict(raw.mesh) ? raw.mesh : {};
  const r = isDict(raw.grid) ? raw.grid : {};
  const kind = oneOf(raw.kind, ["gradient", "mesh", "grid"] as const, d.kind);
  let id = 0;
  const stops = list(g.stops, MAX_STOPS, (s) => (isDict(s) ? { id: ++id, color: hex(s.color, "#000000"), position: num(s.position, 0, 100, 0) } : null));
  const spots = list(m.spots, MAX_SPOTS, (s) =>
    isDict(s) ? { id: ++id, x: num(s.x, 0, 100, 50), y: num(s.y, 0, 100, 50), color: hex(s.color, "#ffffff"), size: num(s.size, 5, 100, 50) } : null,
  );
  const preset = typeof raw.preset === "string" && PRESETS[kind].some((p) => p.id === raw.preset) ? raw.preset : null;
  return {
    kind,
    preset,
    gradient: {
      type: oneOf(g.type, ["linear", "radial", "conic"] as const, "linear"),
      angle: num(g.angle, 0, 360, 135),
      x: num(g.x, 0, 100, 50),
      y: num(g.y, 0, 100, 50),
      blend: oneOf(g.blend, ["srgb", "oklab", "oklch"] as const, "srgb"),
      stops: stops.length >= 2 ? stops : d.gradient.stops,
    },
    mesh: { base: hex(m.base, d.mesh.base), spots: spots.length ? spots : d.mesh.spots },
    grid: {
      pattern: oneOf(r.pattern, ["dot", "line", "cross", "diagonal", "checker"] as const, "dot"),
      cell: num(r.cell, 8, 96, 24),
      width: num(r.width, 1, 6, 1),
      color: hex(r.color, d.grid.color),
      opacity: num(r.opacity, 5, 100, 30),
      bg: hex(r.bg, d.grid.bg),
      fade: oneOf(r.fade, ["none", "center", "bottom", "top"] as const, "none"),
    },
    grain: num(raw.grain, 0, 60, 0),
    drift: num(raw.drift, 0, 60, 0),
  };
}

