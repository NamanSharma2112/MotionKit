/* Data model, presets, CSS import and code generation for the Shadow studio. */

import { hexToRgb, hslToHex, luminance, rgbToHex } from "../lib/playground/color";
import { bool, hex, isDict, list, num, oneOf } from "../lib/playground/validate";

export type Layer = {
  id: string;
  x: number;
  y: number;
  blur: number;
  spread: number;
  opacity: number;
  color: string; // #rrggbb
  inset: boolean;
  visible: boolean;
};

export type BorderStyle = "none" | "solid" | "dashed" | "dotted" | "double";

export type Border = {
  style: BorderStyle;
  width: number;
  color: string;
  radius: number;
};

export type PreviewKind = "button" | "card" | "input" | "badge" | "profile";

/** "auto" follows the site theme tokens; anything else is a hex colour. */
export type Paint = "auto" | string;

export type Preset = {
  name: string;
  desc: string;
  layers: Omit<Layer, "id" | "visible">[];
  border: Border;
  surface?: Paint;
  background?: Paint;
};

let uid = 0;
export const newId = () => `l${Date.now().toString(36)}${(uid++).toString(36)}`;

export const withIds = (layers: Omit<Layer, "id" | "visible">[], prefix?: string): Layer[] =>
  layers.map((l, i) => ({ ...l, id: prefix ? `${prefix}-${i}` : newId(), visible: true }));

/* ── colour helpers ─────────────────────────────── */
/** Readable text colour on top of a paint. */
export const inkOn = (paint: Paint) =>
  paint === "auto" ? "var(--mk-text)" : luminance(paint) > 0.4 ? "#111113" : "#ffffff";

/* ── formatting ─────────────────────────────────── */
const num1 = (v: number) => {
  const r = Math.round(v * 10) / 10;
  return Object.is(r, -0) ? 0 : r;
};
export const px = (v: number) => (num1(v) === 0 ? "0" : `${num1(v)}px`);
const alpha = (a: number) => String(Math.round(a * 100) / 100);

export function rgba(hex: string, a: number, compact = false) {
  const [r, g, b] = hexToRgb(hex);
  return compact ? `rgba(${r},${g},${b},${alpha(a)})` : `rgba(${r}, ${g}, ${b}, ${alpha(a)})`;
}

export function layerToCss(l: Layer, compact = false) {
  const parts = [px(l.x), px(l.y), px(l.blur), px(l.spread), rgba(l.color, l.opacity, compact)];
  return (l.inset ? "inset " : "") + parts.join(" ");
}

export const visibleLayers = (layers: Layer[]) => layers.filter((l) => l.visible);

export function boxShadow(layers: Layer[]) {
  const v = visibleLayers(layers);
  return v.length ? v.map((l) => layerToCss(l)).join(", ") : "none";
}

export const borderCss = (b: Border) => (b.style === "none" || b.width === 0 ? "none" : `${b.width}px ${b.style} ${b.color}`);

const hasBorder = (b: Border) => b.style !== "none" && b.width > 0;

export function buildCss(layers: Layer[], border: Border, dark = false) {
  const value = (ls: Layer[], indent: string) => {
    const v = visibleLayers(ls);
    if (v.length < 2) return ` ${v.length ? layerToCss(v[0]) : "none"}`;
    return `\n${v.map((l) => `${indent}  ${layerToCss(l)}`).join(",\n")}`;
  };
  const lines = [`  box-shadow:${value(layers, "  ")};`];
  if (hasBorder(border)) lines.push(`  border: ${borderCss(border)};`);
  lines.push(`  border-radius: ${px(border.radius)};`);
  const out = `.element {\n${lines.join("\n")}\n}`;
  return dark ? `${out}\n\n.dark .element {\n  box-shadow:${value(darkLayers(layers), "  ")};\n}` : out;
}

export function buildTailwind(layers: Layer[], border: Border, dark = false) {
  const shadow = (ls: Layer[]) => {
    const v = visibleLayers(ls);
    return v.length ? `shadow-[${v.map((l) => layerToCss(l, true).replace(/ /g, "_")).join(",")}]` : "shadow-none";
  };
  const cls = [shadow(layers)];
  if (dark) cls.push(`dark:${shadow(darkLayers(layers))}`);
  if (hasBorder(border)) {
    cls.push(border.width === 1 ? "border" : `border-[${border.width}px]`);
    if (border.style !== "solid") cls.push(`border-${border.style}`);
    cls.push(`border-[${border.color}]`);
  }
  cls.push(border.radius === 0 ? "rounded-none" : `rounded-[${px(border.radius)}]`);
  return cls.join(" ");
}

/** drop-shadow() follows the alpha shape of PNGs, icons and clipped elements.
    It has no spread or inset, and its blur is a standard deviation (half). */
export function buildDropShadow(layers: Layer[]) {
  const v = visibleLayers(layers).filter((l) => !l.inset);
  const value = v.length ? v.map((l) => `drop-shadow(${px(l.x)} ${px(l.y)} ${px(l.blur / 2)} ${rgba(l.color, l.opacity)})`).join("\n    ") : "none";
  return `.icon {\n  filter: ${value};\n}`;
}

/* ── dark variant and elevation scale ───────────── */

/** Neutral shadows vanish on dark surfaces, so they go black and stronger.
    Coloured glows and inset highlights already read well and stay as they are. */
export const darkLayers = (layers: Layer[]): Layer[] =>
  layers.map((l) => {
    if (luminance(l.color) >= 0.2) return { ...l, opacity: l.inset ? l.opacity : Math.round(l.opacity * 25) / 100 };
    const [r, g, b] = hexToRgb(l.color);
    if (Math.max(r, g, b) - Math.min(r, g, b) > 40) return l;
    return { ...l, color: "#000000", opacity: Math.round(Math.min(0.9, l.opacity * 2.6 + 0.06) * 100) / 100 };
  });

export const SCALE = [
  { name: "xs", k: 0.25 },
  { name: "sm", k: 0.5 },
  { name: "md", k: 1 },
  { name: "lg", k: 1.8 },
  { name: "xl", k: 3 },
] as const;

/** The current shadow as step "md", with calmer and higher steps around it.
    Bigger blurs spread the same ink thinner, so higher steps get more opacity. */
export const elevation = (layers: Layer[]) =>
  SCALE.map(({ name, k }) => ({
    name,
    layers: k === 1 ? layers : scaleLayers(layers, k).map((l) => ({ ...l, opacity: Math.min(1, l.opacity * Math.max(1, 1 + (k - 1) * 0.3)) })),
  }));

const oneLine = (layers: Layer[]) => boxShadow(layers);

export function buildTheme(layers: Layer[]) {
  const steps = elevation(layers);
  const vars = (dark: boolean, indent: string) =>
    steps.map((s) => `${indent}--shadow-${s.name}: ${oneLine(dark ? darkLayers(s.layers) : s.layers)};`).join("\n");
  return `/* Tailwind v4: gives you shadow-xs … shadow-xl.
   Without Tailwind, rename @theme to :root and use var(--shadow-md). */
@theme {
${vars(false, "  ")}
}

.dark {
${vars(true, "  ")}
}
`;
}

/** W3C Design Tokens format, read by Tokens Studio, Style Dictionary and Figma plugins. */
export function buildTokens(layers: Layer[]) {
  const dim = (value: number) => ({ value: num1(value), unit: "px" });
  const token = (ls: Layer[]) => ({
    $value: visibleLayers(ls).map((l) => {
      const [r, g, b] = hexToRgb(l.color);
      return {
        color: { colorSpace: "srgb", components: [r, g, b].map((c) => Math.round((c / 255) * 1000) / 1000), alpha: Math.round(l.opacity * 100) / 100, hex: l.color },
        offsetX: dim(l.x),
        offsetY: dim(l.y),
        blur: dim(l.blur),
        spread: dim(l.spread),
        inset: l.inset,
      };
    }),
  });
  const group = (dark: boolean) => Object.fromEntries(elevation(layers).map((s) => [s.name, token(dark ? darkLayers(s.layers) : s.layers)]));
  return JSON.stringify({ shadow: { $type: "shadow", light: group(false), dark: group(true) } }, null, 2);
}

/* ── CSS import ─────────────────────────────────── */
const NAMED: Record<string, string> = { black: "#000000", white: "#ffffff", red: "#ff0000", blue: "#0000ff", green: "#008000", gray: "#808080", grey: "#808080" };

function readColor(raw: string): { color: string; opacity: number } | null {
  const v = raw.trim().toLowerCase();
  if (NAMED[v]) return { color: NAMED[v], opacity: 1 };
  if (v === "transparent") return { color: "#000000", opacity: 0 };
  const h = /^#([0-9a-f]{3,8})$/.exec(v);
  if (h) {
    const full = h[1].length <= 4 ? h[1].replace(/./g, "$&$&") : h[1];
    if (full.length !== 6 && full.length !== 8) return null;
    return { color: `#${full.slice(0, 6)}`, opacity: full.length === 8 ? parseInt(full.slice(6), 16) / 255 : 1 };
  }
  const f = /^(rgb|hsl)a?\((.+)\)$/.exec(v);
  if (!f) return null;
  const parts = f[2].split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3 || parts.length > 4) return null;
  const nums = parts.map((p) => parseFloat(p));
  if (nums.some((x) => !Number.isFinite(x))) return null;
  const opacity = parts[3] === undefined ? 1 : parts[3].endsWith("%") ? nums[3] / 100 : nums[3];
  const color = f[1] === "hsl" ? hslToHex(((nums[0] % 360) + 360) % 360, nums[1], nums[2]) : rgbToHex(nums.slice(0, 3).map((x, i) => (parts[i].endsWith("%") ? x * 2.55 : x)));
  return { color, opacity: Math.min(1, Math.max(0, opacity)) };
}

/** Split on separators that are not inside parentheses. */
function splitTop(s: string, sep: RegExp): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (depth === 0 && sep.test(ch)) {
      if (cur.trim()) out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** Read box-shadow CSS, a bare value or a Tailwind shadow-[…] class. Null when it is not a shadow. */
export function parseShadow(input: string): Omit<Layer, "id" | "visible">[] | null {
  let s = input.replace(/\/\*[\s\S]*?\*\//g, "").trim();
  const tailwind = /shadow-\[([^\]]+)\]/.exec(s);
  if (tailwind) s = tailwind[1].replace(/_/g, " ");
  const decl = /box-shadow\s*:\s*([^;}]+)/i.exec(s);
  if (decl) s = decl[1];
  s = s.replace(/^\s*--[\w-]+\s*:/, "").replace(/;[\s\S]*$/, "").replace(/!important/g, "").trim();
  if (!s || s === "none") return null;
  const layers: Omit<Layer, "id" | "visible">[] = [];
  for (const part of splitTop(s, /,/)) {
    const lengths: number[] = [];
    let paint = { color: "#000000", opacity: 1 };
    let inset = false;
    for (const token of splitTop(part, /\s/)) {
      const len = /^(-?\d*\.?\d+)(px|rem|em)?$/i.exec(token);
      if (token.toLowerCase() === "inset") inset = true;
      else if (len) lengths.push(parseFloat(len[1]) * (len[2] && len[2].toLowerCase() !== "px" ? 16 : 1));
      else {
        const c = readColor(token);
        if (!c) return null;
        paint = c;
      }
    }
    if (lengths.length < 2 || lengths.length > 4) return null;
    const [x, y, blur = 0, spread = 0] = lengths;
    layers.push(clampLayer({ x, y, blur, spread, ...paint, inset }));
  }
  return layers.length ? layers.slice(0, MAX_LAYERS) : null;
}

/* ── geometry ───────────────────────────────────── */
export const MAX_DIST = 64;
export const MAX_LAYERS = 12;

export const clampLayer = <T extends Omit<Layer, "id" | "visible">>(l: T): T => ({
  ...l,
  x: num(l.x, -MAX_DIST, MAX_DIST, 0),
  y: num(l.y, -MAX_DIST, MAX_DIST, 0),
  blur: num(l.blur, 0, 120, 0),
  spread: num(l.spread, -40, 40, 0),
  opacity: num(l.opacity, 0, 1, 1),
});

/** Scale every length so mini previews stay in proportion. */
export const scaleLayers = (layers: Layer[], k: number): Layer[] =>
  layers.map((l) => ({ ...l, x: l.x * k, y: l.y * k, blur: l.blur * k, spread: l.spread * k }));

/** The layer that defines the "light direction": the longest outer offset. */
export function primaryOffset(layers: Layer[]) {
  let best: { angle: number; dist: number } | null = null;
  for (const l of layers) {
    if (!l.visible || l.inset) continue;
    const d = Math.hypot(l.x, l.y);
    if (!best || d > best.dist) best = { angle: Math.atan2(l.y, l.x), dist: d };
  }
  return best;
}

/** Rotate + scale every layer offset so the primary layer points at `angle` with length `dist`. */
export function aimLayers(base: Layer[], angle: number, dist: number): Layer[] {
  const p = primaryOffset(base);
  const round = (v: number) => Math.round(v * 10) / 10 + 0; // + 0 turns -0 into 0
  if (!p || p.dist < 0.01) {
    return base.map((l) =>
      l.inset ? l : { ...l, x: round(Math.cos(angle) * dist), y: round(Math.sin(angle) * dist) },
    );
  }
  const delta = angle - p.angle;
  const k = dist / p.dist;
  const cos = Math.cos(delta);
  const sin = Math.sin(delta);
  return base.map((l) => ({
    ...l,
    x: round((l.x * cos - l.y * sin) * k),
    y: round((l.x * sin + l.y * cos) * k),
  }));
}

/* ── smooth generator ───────────────────────────── */
export type SmoothParams = {
  count: number;
  distance: number;
  softness: number;
  darkness: number;
  color: string;
};

/** Offsets roughly double each layer (exponential ease-in), alpha is split so the stack
    reaches `darkness` where all layers overlap. */
export function smoothLayers(p: SmoothParams, angleRad: number): Omit<Layer, "id" | "visible">[] {
  const n = p.count;
  const per = 1 - Math.pow(1 - p.darkness, 1 / n);
  const round = (v: number) => Math.round(v * 10) / 10 + 0; // + 0 turns -0 into 0
  return Array.from({ length: n }, (_, i) => {
    const e = (Math.pow(2, i + 1) - 1) / (Math.pow(2, n) - 1);
    const d = p.distance * e;
    return {
      x: round(Math.cos(angleRad) * d),
      y: round(Math.sin(angleRad) * d),
      blur: round(d * p.softness),
      spread: round(-d * 0.15),
      opacity: Math.round(per * 100) / 100,
      color: p.color,
      inset: false,
    };
  });
}

/* ── presets ────────────────────────────────────── */
const ink = "#0b0b0c";
const L = (x: number, y: number, blur: number, spread: number, opacity: number, color = ink, inset = false) => ({
  x, y, blur, spread, opacity, color, inset,
});
const noBorder: Border = { style: "none", width: 1, color: "#e4e4e7", radius: 14 };

export const PRESETS: Preset[] = [
  {
    name: "Subtle",
    desc: "Hairline lift",
    layers: [L(0, 1, 2, 0, 0.06), L(0, 1, 3, 0, 0.1)],
    border: { style: "solid", width: 1, color: "#e4e4e7", radius: 12 },
  },
  {
    name: "Soft",
    desc: "Diffuse, calm",
    layers: [L(0, 1, 2, 0, 0.04), L(0, 4, 8, -2, 0.06), L(0, 12, 24, -6, 0.1)],
    border: { ...noBorder, radius: 16 },
  },
  {
    name: "Floating",
    desc: "High elevation",
    layers: [L(0, 2, 4, 0, 0.04), L(0, 12, 20, -8, 0.12), L(0, 32, 56, -16, 0.22)],
    border: { ...noBorder, radius: 18 },
  },
  {
    name: "Sharp",
    desc: "Crisp ring + edge",
    layers: [L(0, 0, 0, 1, 0.08), L(0, 2, 0, 0, 0.1)],
    border: { ...noBorder, radius: 8 },
  },
  {
    name: "Layered",
    desc: "Five doubling layers",
    layers: [L(0, 1, 1, 0, 0.08), L(0, 2, 2, 0, 0.08), L(0, 4, 4, 0, 0.08), L(0, 8, 8, 0, 0.08), L(0, 16, 16, 0, 0.08)],
    border: { ...noBorder, radius: 14 },
  },
  {
    name: "Inner glow",
    desc: "Lit from inside",
    layers: [L(0, 0, 14, 2, 0.35, "#1f6bff", true), L(0, 0, 0, 1, 0.5, "#1f6bff", true)],
    border: { ...noBorder, radius: 14 },
  },
  {
    name: "Neumorphic",
    desc: "Extruded surface",
    layers: [L(10, 10, 20, 0, 0.6, "#a3b1c6"), L(-10, -10, 20, 0, 0.9, "#ffffff")],
    border: { ...noBorder, radius: 22 },
    surface: "#e0e5ec",
    background: "#e0e5ec",
  },
  {
    name: "Coloured glow",
    desc: "Tinted halo",
    layers: [L(0, 2, 6, 0, 0.3, "#5b5bf6"), L(0, 12, 32, -6, 0.55, "#5b5bf6")],
    border: { ...noBorder, radius: 14 },
    surface: "#5b5bf6",
  },
  {
    name: "Brutalist",
    desc: "Hard offset",
    layers: [L(6, 6, 0, 0, 1, "#000000")],
    border: { style: "solid", width: 2, color: "#000000", radius: 4 },
    surface: "#fde68a",
    background: "#fafaf9",
  },
  {
    name: "Pressed",
    desc: "Pushed in",
    layers: [L(0, 2, 4, 0, 0.12, ink, true), L(0, 1, 1, 0, 0.06, ink, true)],
    border: { style: "solid", width: 1, color: "#d4d4d8", radius: 12 },
  },
];

export const DEFAULT_PRESET = PRESETS[1];

export const SWATCHES = ["#0b0b0c", "#64748b", "#1f6bff", "#5b5bf6", "#ec4899", "#ef4444", "#f97316", "#ffffff"];
export const SURFACE_SWATCHES = ["#ffffff", "#f4f4f5", "#18181b", "#1f6bff", "#5b5bf6", "#fde68a", "#e0e5ec"];
export const BORDER_SWATCHES = ["#e4e4e7", "#d4d4d8", "#a1a1aa", "#000000", "#1f6bff", "#ffffff"];

/* ── document ───────────────────────────────────── */
export type Doc = {
  layers: Layer[];
  border: Border;
  kind: PreviewKind;
  background: Paint;
  surface: Paint;
  smooth: SmoothParams;
  angle: number; // shadow direction, radians
};

export const KINDS: PreviewKind[] = ["button", "card", "input", "badge", "profile"];
export const BORDER_STYLES: BorderStyle[] = ["none", "solid", "dashed", "dotted", "double"];
export const DEFAULT_SMOOTH: SmoothParams = { count: 5, distance: 24, softness: 1.6, darkness: 0.28, color: ink };

export const DEFAULT_DOC: Doc = {
  layers: withIds(DEFAULT_PRESET.layers, "init"),
  border: DEFAULT_PRESET.border,
  kind: "card",
  background: "auto",
  surface: "auto",
  smooth: DEFAULT_SMOOTH,
  angle: Math.PI / 2,
};

const paint = (v: unknown): Paint => (v === "auto" ? "auto" : hex(v, "") || "auto");

export function parseDoc(raw: unknown): Doc {
  if (!isDict(raw) || !Array.isArray(raw.layers)) return DEFAULT_DOC;
  const b = isDict(raw.border) ? raw.border : {};
  const s = isDict(raw.smooth) ? raw.smooth : {};
  const db = DEFAULT_PRESET.border;
  return {
    layers: list(raw.layers, MAX_LAYERS, (l) =>
      isDict(l)
        ? clampLayer({
            id: newId(),
            x: l.x as number,
            y: l.y as number,
            blur: l.blur as number,
            spread: l.spread as number,
            opacity: l.opacity as number,
            color: hex(l.color, ink),
            inset: bool(l.inset, false),
            visible: bool(l.visible, true),
          })
        : null,
    ),
    border: { style: oneOf(b.style, BORDER_STYLES, db.style), width: num(b.width, 0, 12, db.width), color: hex(b.color, db.color), radius: num(b.radius, 0, 64, db.radius) },
    kind: oneOf(raw.kind, KINDS, "card"),
    background: paint(raw.background),
    surface: paint(raw.surface),
    smooth: {
      count: Math.round(num(s.count, 2, 8, DEFAULT_SMOOTH.count)),
      distance: num(s.distance, 2, MAX_DIST, DEFAULT_SMOOTH.distance),
      softness: num(s.softness, 0.5, 3, DEFAULT_SMOOTH.softness),
      darkness: num(s.darkness, 0.04, 0.8, DEFAULT_SMOOTH.darkness),
      color: hex(s.color, DEFAULT_SMOOTH.color),
    },
    angle: num(raw.angle, -Math.PI * 4, Math.PI * 4, Math.PI / 2),
  };
}

export function randomDoc(prev: Doc, rand: () => number = Math.random): Doc {
  const angle = Math.PI / 2 + (rand() - 0.5) * 1.6;
  const tinted = rand() < 0.4;
  const color = tinted ? hslToHex(rand() * 360, 70, 45) : ink;
  const smooth: SmoothParams = {
    count: 3 + Math.floor(rand() * 4),
    distance: 6 + Math.round(rand() * 40),
    softness: Math.round((1 + rand() * 1.6) * 10) / 10,
    darkness: Math.round((tinted ? 0.35 + rand() * 0.35 : 0.16 + rand() * 0.24) * 100) / 100,
    color,
  };
  return { ...prev, layers: withIds(smoothLayers(smooth, angle)), smooth, angle, border: { ...prev.border, style: "none", radius: 6 + Math.round(rand() * 22) } };
}
