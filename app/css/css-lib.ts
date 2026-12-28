/* State, presets and code generation for the CSS playground.
   The element has a base look plus sparse overrides for hover, pressed and
   enter. Every export is generated from that one model. */

import { bezierCss, springCss, springDuration, type Bezier, type Spring } from "../lib/playground/easing";
import { hslToHex, randomPalette } from "../lib/playground/color";
import { hex, isDict, num, oneOf } from "../lib/playground/validate";

export type Fill = "solid" | "linear" | "radial";

export type Props = {
  width: number;
  height: number;
  radius: number;
  borderWidth: number;
  borderColor: string;
  rotate: number;
  rotateX: number;
  rotateY: number;
  scale: number;
  skewX: number;
  skewY: number;
  tx: number;
  ty: number;
  blur: number;
  opacity: number;
  brightness: number; // %
  contrast: number; // %
  saturate: number; // %
  hue: number; // deg
  shadow: number; // elevation, px
  shadowColor: string;
  fill: Fill;
  angle: number;
  c1: string;
  c2: string;
};

export const DEFAULTS: Props = {
  width: 180,
  height: 180,
  radius: 28,
  borderWidth: 0,
  borderColor: "#ffffff",
  rotate: 0,
  rotateX: 0,
  rotateY: 0,
  scale: 1,
  skewX: 0,
  skewY: 0,
  tx: 0,
  ty: 0,
  blur: 0,
  opacity: 1,
  brightness: 100,
  contrast: 100,
  saturate: 100,
  hue: 0,
  shadow: 0,
  shadowColor: "#0b0b0c",
  fill: "linear",
  angle: 135,
  c1: "#1f6bff",
  c2: "#a855f7",
};

/** Limits for every numeric property: used by the sliders and by the parser. */
export const LIMITS = {
  width: [40, 320],
  height: [40, 320],
  radius: [0, 160],
  borderWidth: [0, 16],
  rotate: [-180, 180],
  rotateX: [-80, 80],
  rotateY: [-180, 180],
  scale: [0, 2],
  skewX: [-40, 40],
  skewY: [-40, 40],
  tx: [-160, 160],
  ty: [-160, 160],
  blur: [0, 30],
  opacity: [0, 1],
  brightness: [0, 200],
  contrast: [0, 200],
  saturate: [0, 250],
  hue: [-180, 180],
  shadow: [0, 80],
  angle: [0, 360],
} as const satisfies Partial<Record<keyof Props, readonly [number, number]>>;

export type NumericKey = keyof typeof LIMITS;

export type Group = "shape" | "transform" | "effects" | "fill";

export const GROUP_KEYS: Record<Group, (keyof Props)[]> = {
  shape: ["width", "height", "radius", "borderWidth", "borderColor"],
  transform: ["rotate", "rotateX", "rotateY", "scale", "skewX", "skewY", "tx", "ty"],
  effects: ["shadow", "shadowColor", "opacity", "blur", "brightness", "contrast", "saturate", "hue"],
  fill: ["fill", "angle", "c1", "c2"],
};

/* ── states ─────────────────────────────────────── */
export const STATES = ["base", "hover", "press", "enter"] as const;
export type StateName = (typeof STATES)[number];
export type Overrides = Partial<Props>;

export type Timing = {
  kind: "bezier" | "spring";
  bezier: Bezier;
  spring: Spring;
  duration: number;
  delay: number;
};

export type Doc = {
  base: Props;
  hover: Overrides;
  press: Overrides;
  enter: Overrides;
  timing: Timing;
};

export const EASINGS: { name: string; value: Bezier }[] = [
  { name: "Ease out", value: [0.23, 1, 0.32, 1] },
  { name: "Ease in-out", value: [0.77, 0, 0.18, 1] },
  { name: "Overshoot", value: [0.34, 1.56, 0.64, 1] },
  { name: "Anticipate", value: [0.68, -0.4, 0.27, 1.2] },
  { name: "Standard", value: [0.2, 0, 0, 1] },
  { name: "Linear", value: [0, 0, 1, 1] },
];

export const SPRINGS: { name: string; value: Spring }[] = [
  { name: "Snappy", value: { stiffness: 420, damping: 32, mass: 1 } },
  { name: "Gentle", value: { stiffness: 140, damping: 20, mass: 1 } },
  { name: "Bouncy", value: { stiffness: 320, damping: 14, mass: 1 } },
  { name: "Heavy", value: { stiffness: 200, damping: 26, mass: 2.4 } },
];

export const DEFAULT_TIMING: Timing = { kind: "bezier", bezier: EASINGS[0].value, spring: SPRINGS[0].value, duration: 300, delay: 0 };

export const DEFAULT_DOC: Doc = { base: DEFAULTS, hover: {}, press: {}, enter: {}, timing: DEFAULT_TIMING };

/** What the element looks like in a state. Pressed sits on top of hover, as :active does. */
export function resolve(doc: Doc, state: StateName): Props {
  if (state === "hover") return { ...doc.base, ...doc.hover };
  if (state === "press") return { ...doc.base, ...doc.hover, ...doc.press };
  if (state === "enter") return { ...doc.base, ...doc.enter };
  return doc.base;
}

/** The look a state's overrides are measured against. */
export const parentOf = (doc: Doc, state: StateName): Props => (state === "press" ? resolve(doc, "hover") : doc.base);

/** Set one property in one state, dropping overrides that match what they inherit. */
export function setProp<K extends keyof Props>(doc: Doc, state: StateName, key: K, value: Props[K]): Doc {
  if (state === "base") return { ...doc, base: { ...doc.base, [key]: value } };
  const next = { ...doc[state], [key]: value };
  if (parentOf(doc, state)[key] === value) delete next[key];
  return { ...doc, [state]: next };
}

export function resetGroup(doc: Doc, state: StateName, group: Group): Doc {
  if (state === "base") {
    const base = { ...doc.base } as Record<keyof Props, unknown>;
    for (const k of GROUP_KEYS[group]) base[k] = DEFAULTS[k];
    return { ...doc, base: base as Props };
  }
  const next = { ...doc[state] };
  for (const k of GROUP_KEYS[group]) delete next[k];
  return { ...doc, [state]: next };
}

/* ── presets ────────────────────────────────────── */
export type Preset = {
  name: string;
  desc: string;
  base: Overrides;
  hover?: Overrides;
  press?: Overrides;
  enter?: Overrides;
  timing?: Partial<Timing>;
};

const spring = (i: number): Partial<Timing> => ({ kind: "spring", spring: SPRINGS[i].value });

export const PRESETS: Preset[] = [
  { name: "Default", desc: "Clean slate", base: {} },
  {
    name: "Lift card",
    desc: "Rises on hover",
    base: { width: 220, height: 150, radius: 20, shadow: 10, c1: "#334155", c2: "#0f172a", angle: 160 },
    hover: { ty: -8, shadow: 34 },
    press: { ty: -2, shadow: 14 },
    enter: { ty: 24, opacity: 0 },
  },
  {
    name: "Push button",
    desc: "Presses in",
    base: { width: 200, height: 60, radius: 14, fill: "solid", c1: "#1f6bff", shadow: 14, shadowColor: "#1f6bff" },
    hover: { c1: "#3b7dff" },
    press: { scale: 0.96, shadow: 4 },
    timing: { duration: 160 },
  },
  {
    name: "Tilt tile",
    desc: "3D turn",
    base: { width: 180, height: 220, radius: 22, c1: "#f97316", c2: "#ec4899", shadow: 20, shadowColor: "#9d174d" },
    hover: { rotateX: 14, rotateY: -22, scale: 1.05, shadow: 40 },
    timing: spring(1),
  },
  {
    name: "Pop badge",
    desc: "Springy scale",
    base: { width: 120, height: 120, radius: 60, c1: "#22c55e", c2: "#14b8a6", angle: 160 },
    hover: { scale: 1.12, rotate: 8 },
    press: { scale: 0.92, rotate: 0 },
    enter: { scale: 0.4, opacity: 0 },
    timing: spring(2),
  },
  {
    name: "Focus pull",
    desc: "Blurs in",
    base: { width: 240, height: 120, radius: 18, c1: "#a855f7", c2: "#6366f1", angle: 90 },
    hover: { brightness: 112, saturate: 130 },
    enter: { blur: 16, opacity: 0, scale: 1.08 },
    timing: { duration: 600 },
  },
  {
    name: "Slanted",
    desc: "Straightens up",
    base: { width: 240, height: 90, radius: 12, skewX: -14, angle: 90, c1: "#22d3ee", c2: "#1f6bff" },
    hover: { skewX: 0, tx: 8 },
    timing: { duration: 280 },
  },
  {
    name: "Ghost",
    desc: "Fades forward",
    base: { opacity: 0.5, saturate: 40, scale: 0.94, c1: "#64748b", c2: "#cbd5e1" },
    hover: { opacity: 1, saturate: 100, scale: 1, c1: "#64748b", c2: "#cbd5e1" },
    timing: { duration: 400 },
  },
];

export const presetDoc = (p: Preset): Doc => ({
  base: { ...DEFAULTS, ...p.base },
  hover: p.hover ?? {},
  press: p.press ?? {},
  enter: p.enter ?? {},
  timing: { ...DEFAULT_TIMING, ...p.timing },
});

export function randomDoc(rand: () => number = Math.random): Doc {
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
  const between = (a: number, b: number) => Math.round(a + rand() * (b - a)) + 0; // + 0 turns -0 into 0
  const [c1, c2] = randomPalette(2, rand);
  const hover = pick<Overrides>([
    { ty: -between(4, 12), shadow: between(28, 46) },
    { scale: 1 + between(4, 12) / 100, rotate: between(-8, 8) },
    { rotateX: between(-18, 18), rotateY: between(-26, 26) },
    { hue: between(20, 60), brightness: between(105, 118) },
  ]);
  return {
    base: {
      ...DEFAULTS,
      width: between(120, 260),
      height: between(80, 220),
      radius: between(4, 60),
      angle: between(0, 24) * 15,
      fill: pick(["linear", "linear", "radial"] as const),
      c1,
      c2,
      shadow: between(6, 24),
      shadowColor: hslToHex(between(0, 360), 40, 16),
    },
    hover,
    press: { scale: 0.96 },
    enter: pick<Overrides>([{ opacity: 0, ty: 24 }, { opacity: 0, scale: 0.7 }, { opacity: 0, blur: 12 }]),
    timing: rand() < 0.5 ? { ...DEFAULT_TIMING, ...spring(between(0, 3)) } : { ...DEFAULT_TIMING, bezier: pick(EASINGS).value, duration: between(4, 12) * 50 },
  };
}

/* ── CSS values ─────────────────────────────────── */
const NOTHING: ReadonlySet<string> = new Set();

const n = (v: number) => {
  const r = Math.round(v * 100) / 100;
  return String(Object.is(r, -0) ? 0 : r);
};

/** Same function order as Motion, so the CSS and Motion exports render alike.
    `keep` lists functions to write out even at their neutral value. */
export function transformOf(p: Props, keep: ReadonlySet<string> = NOTHING) {
  const parts: [name: string, used: boolean, css: string][] = [
    ["perspective", Boolean(p.rotateX || p.rotateY), "perspective(800px)"],
    ["translate", Boolean(p.tx || p.ty), `translate(${n(p.tx)}px, ${n(p.ty)}px)`],
    ["scale", p.scale !== 1, `scale(${n(p.scale)})`],
    ["rotate", Boolean(p.rotate), `rotate(${n(p.rotate)}deg)`],
    ["rotateX", Boolean(p.rotateX), `rotateX(${n(p.rotateX)}deg)`],
    ["rotateY", Boolean(p.rotateY), `rotateY(${n(p.rotateY)}deg)`],
    ["skewX", Boolean(p.skewX), `skewX(${n(p.skewX)}deg)`],
    ["skewY", Boolean(p.skewY), `skewY(${n(p.skewY)}deg)`],
  ];
  if (!parts.some(([, used]) => used)) return "none";
  return parts.filter(([name, used]) => used || keep.has(name)).map(([, , css]) => css).join(" ");
}

const FILTERS = [
  ["blur", "blur", "px", 0],
  ["brightness", "brightness", "%", 100],
  ["contrast", "contrast", "%", 100],
  ["saturate", "saturate", "%", 100],
  ["hue", "hue-rotate", "deg", 0],
] as const;

export function filterOf(p: Props, keep: ReadonlySet<string> = NOTHING) {
  if (FILTERS.every(([key, , , neutral]) => p[key] === neutral)) return "none";
  return FILTERS.filter(([key, fn, , neutral]) => p[key] !== neutral || keep.has(fn))
    .map(([key, fn, unit]) => `${fn}(${n(p[key])}${unit})`)
    .join(" ");
}

export const backgroundOf = (p: Props) =>
  p.fill === "solid" ? p.c1 : p.fill === "radial" ? `radial-gradient(circle at 30% 25%, ${p.c1}, ${p.c2})` : `linear-gradient(${n(p.angle)}deg, ${p.c1}, ${p.c2})`;

export function shadowOf(p: Props) {
  if (!p.shadow) return "none";
  const v = (k: number) => `${n(Math.round(p.shadow * k * 10) / 10)}px`;
  const mix = (a: number) => {
    const int = parseInt(p.shadowColor.slice(1), 16);
    return `rgb(${int >> 16} ${(int >> 8) & 255} ${int & 255} / ${a}%)`;
  };
  return `0 ${v(0.1)} ${v(0.25)} ${mix(12)}, 0 ${v(0.6)} ${v(1.2)} -${v(0.25)} ${mix(32)}`;
}

export const borderOf = (p: Props) => (p.borderWidth ? `${n(p.borderWidth)}px solid ${p.borderColor}` : "none");

/* ── declarations ───────────────────────────────── */
type Decl = readonly [property: string, value: string];

const functionNames = (css: string) => (css === "none" ? [] : [...css.matchAll(/([a-zA-Z-]+)\(/g)].map((m) => m[1]));

/** Browsers interpolate transform and filter lists step by step only when the
    functions line up; otherwise a rotation collapses into a matrix. When states
    use different functions, return the union so every state can be padded. */
export function paddingFor(doc: Doc): ReadonlySet<string> {
  const keep = new Set<string>();
  for (const css of [transformOf, filterOf]) {
    const lists = STATES.map((s) => functionNames(css(resolve(doc, s)))).filter((l) => l.length);
    if (new Set(lists.map((l) => l.join())).size > 1) for (const name of lists.flat()) keep.add(name);
  }
  return keep;
}

function declarations(p: Props, keep: ReadonlySet<string>): Decl[] {
  return [
    ["width", `${n(p.width)}px`],
    ["height", `${n(p.height)}px`],
    ["border", borderOf(p)],
    ["border-radius", `${n(p.radius)}px`],
    ["background", backgroundOf(p)],
    ["box-shadow", shadowOf(p)],
    ["transform", transformOf(p, keep)],
    ["filter", filterOf(p, keep)],
    ["opacity", n(p.opacity)],
  ];
}

const NEUTRAL: Record<string, string> = { border: "none", "box-shadow": "none", transform: "none", filter: "none", opacity: "1" };

const baseDecls = (doc: Doc) => declarations(doc.base, paddingFor(doc)).filter(([k, v]) => NEUTRAL[k] !== v);

/** Only what the state changes relative to the state it builds on. */
export function stateDecls(doc: Doc, state: Exclude<StateName, "base">): Decl[] {
  const keep = paddingFor(doc);
  const from = new Map(declarations(parentOf(doc, state), keep));
  return declarations(resolve(doc, state), keep).filter(([k, v]) => from.get(k) !== v);
}

/** Properties the browser has to transition between base, hover and pressed. */
export function transitioned(doc: Doc): string[] {
  const names = new Set([...stateDecls(doc, "hover"), ...stateDecls(doc, "press")].map(([k]) => k));
  return [...names].flatMap((k) => (k === "background" ? (doc.base.fill === "solid" ? ["background-color"] : []) : [k]));
}

/** Gradients cannot be transitioned; the UI explains that when it matters. */
export const gradientChanges = (doc: Doc) =>
  (["hover", "press"] as const).some((s) => {
    const p = resolve(doc, s);
    return (p.fill !== "solid" || doc.base.fill !== "solid") && backgroundOf(p) !== backgroundOf(doc.base);
  });

export const easingCss = (t: Timing) => (t.kind === "spring" ? springCss(t.spring) : bezierCss(t.bezier));
export const durationMs = (t: Timing) => (t.kind === "spring" ? Math.round(springDuration(t.spring) * 1000) : t.duration);

const block = (selector: string, lines: string[], indent = "") => `${indent}${selector} {\n${lines.map((l) => `${indent}  ${l}`).join("\n")}\n${indent}}`;

export function buildCss(doc: Doc): string {
  const css = (d: readonly Decl[]) => d.map(([k, v]) => `${k}: ${v};`);
  const time = `var(--element-duration)${doc.timing.delay ? ` ${doc.timing.delay}ms` : ""}`;
  const moving = transitioned(doc);
  const enter = stateDecls(doc, "enter");
  const hover = stateDecls(doc, "hover");
  const press = stateDecls(doc, "press");
  const animated = moving.length > 0 || enter.length > 0;

  const base = css(baseDecls(doc));
  if (animated) base.unshift(`--element-duration: ${durationMs(doc.timing)}ms;`, `--element-ease: ${easingCss(doc.timing)};`);
  if (moving.length) base.push(`transition: ${moving.map((p) => `${p} var(--element-duration) var(--element-ease)`).join(moving.length > 1 ? ",\n    " : "")};`);
  if (enter.length) base.push(`animation: element-in ${time} var(--element-ease) backwards;`);

  const out = [block(".element", base)];
  if (hover.length) out.push(`@media (hover: hover) {\n${block(".element:hover", css(hover), "  ")}\n}`);
  if (press.length) out.push(block(".element:active", css(press)));
  if (enter.length) out.push(`@keyframes element-in {\n${block("from", css(enter), "  ")}\n}`);
  if (animated) {
    const off = [...(moving.length ? ["transition: none;"] : []), ...(enter.length ? ["animation: none;"] : [])];
    out.push(`@media (prefers-reduced-motion: reduce) {\n${block(".element", off, "  ")}\n}`);
  }
  return out.join("\n\n");
}

/* ── Tailwind ───────────────────────────────────── */
const tw = (v: string) => v.replace(/,\s+/g, ",").replace(/\s+/g, "_");

function twClass([k, v]: Decl): string {
  switch (k) {
    case "width":
      return `w-[${v}]`;
    case "height":
      return `h-[${v}]`;
    case "border-radius":
      return `rounded-[${v}]`;
    case "opacity":
      return `opacity-[${v}]`;
    case "background":
      return v.startsWith("#") ? `bg-[${v}]` : `bg-[image:${tw(v)}]`;
    case "box-shadow":
      return v === "none" ? "shadow-none" : `shadow-[${tw(v)}]`;
    default:
      return `[${k}:${tw(v)}]`;
  }
}

export function buildTailwind(doc: Doc): string {
  const moving = transitioned(doc);
  const enter = stateDecls(doc, "enter");
  const ease = tw(easingCss(doc.timing));
  const ms = durationMs(doc.timing);
  const groups = [
    baseDecls(doc).map(twClass),
    stateDecls(doc, "hover").map((d) => `hover:${twClass(d)}`),
    stateDecls(doc, "press").map((d) => `active:${twClass(d)}`),
    moving.length ? [`transition-[${moving.join(",")}]`, `duration-[${ms}ms]`, `ease-[${ease}]`, "motion-reduce:transition-none"] : [],
    enter.length ? [`animate-[element-in_${ms}ms_${ease}${doc.timing.delay ? `_${doc.timing.delay}ms` : ""}_backwards]`, "motion-reduce:animate-none"] : [],
  ].filter((g) => g.length);
  const markup = `<div\n  className="\n${groups.map((g) => `    ${g.join(" ")}`).join("\n")}\n  "\n/>`;
  if (!enter.length) return markup;
  const frames = `/* Add to your global CSS */\n@keyframes element-in {\n  from {\n${enter.map(([k, v]) => `    ${k}: ${v};`).join("\n")}\n  }\n}`;
  return `${markup}\n\n${frames}`;
}

/* ── Motion ─────────────────────────────────────── */
const MOTION_KEYS: [keyof Props, string][] = [
  ["width", "width"],
  ["height", "height"],
  ["radius", "borderRadius"],
  ["tx", "x"],
  ["ty", "y"],
  ["scale", "scale"],
  ["rotate", "rotate"],
  ["rotateX", "rotateX"],
  ["rotateY", "rotateY"],
  ["skewX", "skewX"],
  ["skewY", "skewY"],
  ["opacity", "opacity"],
];

function motionValues(p: Props, keep: ReadonlySet<string>): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  for (const [key, name] of MOTION_KEYS) out[name] = Math.round((p[key] as number) * 100) / 100;
  out.filter = filterOf(p, keep);
  out.boxShadow = shadowOf(p);
  if (p.fill === "solid") out.backgroundColor = p.c1;
  else out.backgroundImage = backgroundOf(p);
  if (p.borderWidth) out.border = borderOf(p);
  return out;
}

const MOTION_NEUTRAL: Record<string, string | number> = { x: 0, y: 0, scale: 1, rotate: 0, rotateX: 0, rotateY: 0, skewX: 0, skewY: 0, opacity: 1, filter: "none", boxShadow: "none" };

const diff = (a: Record<string, string | number>, b: Record<string, string | number>) => Object.fromEntries(Object.entries(b).filter(([k, v]) => a[k] !== v));

const literal = (o: Record<string, string | number | number[]>, indent: string) => {
  const entries = Object.entries(o).map(([k, v]) => `${k}: ${JSON.stringify(v).replace(/,(?=\S)/g, Array.isArray(v) ? ", " : ",")}`);
  const oneLine = `{ ${entries.join(", ")} }`;
  return oneLine.length <= 76 ? oneLine : `{\n${entries.map((e) => `${indent}  ${e},`).join("\n")}\n${indent}}`;
};

export function buildMotion(doc: Doc): string {
  const keep = paddingFor(doc);
  const values = (s: StateName) => motionValues(resolve(doc, s), keep);
  const base = values("base");
  const hover = diff(base, values("hover"));
  const press = diff(values("hover"), values("press"));
  const enter = diff(base, values("enter"));
  // Whatever moves has to live in `animate`; the rest is plain style.
  const moving = new Set([...Object.keys(hover), ...Object.keys(press), ...Object.keys(enter)]);
  const animate = Object.fromEntries(Object.entries(base).filter(([k]) => moving.has(k)));
  const style = Object.fromEntries(Object.entries(base).filter(([k, v]) => !moving.has(k) && MOTION_NEUTRAL[k] !== v));
  if (STATES.some((s) => resolve(doc, s).rotateX || resolve(doc, s).rotateY)) style.transformPerspective = 800;

  const t = doc.timing;
  const delay: Record<string, number> = t.delay ? { delay: t.delay / 1000 } : {};
  const transition = t.kind === "spring" ? { type: "spring", ...t.spring, ...delay } : { duration: t.duration / 1000, ease: t.bezier, ...delay };

  const props = [`style={${literal(style, "        ")}}`];
  if (Object.keys(enter).length) props.push(`initial={${literal(enter, "        ")}}`);
  if (Object.keys(animate).length) props.push(`animate={${literal(animate, "        ")}}`);
  if (Object.keys(hover).length) props.push(`whileHover={${literal(hover, "        ")}}`);
  if (Object.keys(press).length) props.push(`whileTap={${literal(press, "        ")}}`);
  if (moving.size) props.push(`transition={${literal(transition, "        ")}}`);

  return `"use client";

import type { ReactNode } from "react";
import { MotionConfig, motion } from "motion/react";

export default function Element({ children }: { children?: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        ${props.join("\n        ")}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}
`;
}

/* ── restoring saved or shared state ────────────── */
const COLOR_KEYS = ["borderColor", "shadowColor", "c1", "c2"] as const;

function parseOverrides(raw: unknown): Overrides {
  if (!isDict(raw)) return {};
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(LIMITS) as NumericKey[]) {
    if (typeof raw[key] === "number") out[key] = num(raw[key], LIMITS[key][0], LIMITS[key][1], DEFAULTS[key]);
  }
  for (const key of COLOR_KEYS) if (typeof raw[key] === "string") out[key] = hex(raw[key], DEFAULTS[key]);
  if (typeof raw.fill === "string") out.fill = oneOf(raw.fill, ["solid", "linear", "radial"] as const, "linear");
  return out as Overrides;
}

export function parseDoc(raw: unknown): Doc {
  if (!isDict(raw)) return DEFAULT_DOC;
  const t = isDict(raw.timing) ? raw.timing : {};
  const b = Array.isArray(t.bezier) ? t.bezier : [];
  const s = isDict(t.spring) ? t.spring : {};
  const d = DEFAULT_TIMING;
  return {
    base: { ...DEFAULTS, ...parseOverrides(raw.base) },
    hover: parseOverrides(raw.hover),
    press: parseOverrides(raw.press),
    enter: parseOverrides(raw.enter),
    timing: {
      kind: oneOf(t.kind, ["bezier", "spring"] as const, d.kind),
      bezier: [num(b[0], 0, 1, d.bezier[0]), num(b[1], -1, 2, d.bezier[1]), num(b[2], 0, 1, d.bezier[2]), num(b[3], -1, 2, d.bezier[3])],
      spring: { stiffness: num(s.stiffness, 20, 800, d.spring.stiffness), damping: num(s.damping, 4, 80, d.spring.damping), mass: num(s.mass, 0.2, 5, d.spring.mass) },
      duration: num(t.duration, 50, 3000, d.duration),
      delay: num(t.delay, 0, 2000, d.delay),
    },
  };
}

export const SWATCHES = ["#1f6bff", "#22d3ee", "#a855f7", "#ec4899", "#ef4444", "#f97316", "#22c55e", "#0b0b0c"];
