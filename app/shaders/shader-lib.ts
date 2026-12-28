/* Saved state for the shader playground, plus Shadertoy conversion. */

import { randomPalette } from "../lib/playground/color";
import { hex, isDict, list, num, oneOf, text } from "../lib/playground/validate";
import { controlsFor } from "./controls-cache";
import { type Control, type UniformValues } from "./engine";
import { DEFAULT_PRESET_ID, presets, templates } from "./presets";

export type SavedShader = { id: string; name: string; code: string };
export type Quality = "0.5" | "1" | "2";
export type Doc = {
  mode: "presets" | "custom";
  preset: string;
  /** Tweaks per preset id. */
  values: Record<string, UniformValues>;
  code: string;
  customValues: UniformValues;
  speed: number;
  /** Highest device pixel ratio to render at. */
  quality: Quality;
  clip: number;
  library: SavedShader[];
};

export const QUALITIES: readonly Quality[] = ["0.5", "1", "2"];
const MAX_CODE = 100_000;
export const MAX_LIBRARY = 40;

export const DEFAULT_DOC: Doc = {
  mode: "presets",
  preset: DEFAULT_PRESET_ID,
  values: {},
  code: templates[0].source,
  customValues: {},
  speed: 1,
  quality: "2",
  clip: 5,
  library: [],
};

export function clampValues(controls: Control[], raw: unknown): UniformValues {
  const out: UniformValues = {};
  if (!isDict(raw)) return out;
  for (const c of controls) {
    if (!Object.hasOwn(raw, c.name)) continue;
    out[c.name] = c.kind === "range" ? num(raw[c.name], c.min, c.max, c.def) : hex(raw[c.name], c.def);
  }
  return out;
}

/** Custom uniforms are only known after parsing the code, so check shape alone. */
function looseValues(raw: unknown): UniformValues {
  if (!isDict(raw)) return {};
  const ok = Object.entries(raw).filter(([k, v]) => /^[A-Za-z_]\w{0,63}$/.test(k) && (typeof v === "number" ? Number.isFinite(v) : typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)));
  return Object.fromEntries(ok.slice(0, 64)) as UniformValues;
}

export function parseDoc(raw: unknown): Doc {
  if (!isDict(raw)) return DEFAULT_DOC;
  const rawValues = isDict(raw.values) ? raw.values : {};
  const values: Doc["values"] = {};
  for (const p of presets) {
    if (!Object.hasOwn(rawValues, p.id)) continue;
    const v = clampValues(controlsFor(p), rawValues[p.id]);
    if (Object.keys(v).length) values[p.id] = v;
  }
  return {
    mode: oneOf(raw.mode, ["presets", "custom"] as const, "presets"),
    preset: oneOf(raw.preset, presets.map((p) => p.id), DEFAULT_PRESET_ID),
    values,
    code: text(raw.code, MAX_CODE, DEFAULT_DOC.code),
    customValues: looseValues(raw.customValues),
    speed: num(raw.speed, 0, 3, 1),
    quality: oneOf(raw.quality, QUALITIES, "2"),
    clip: Math.round(num(raw.clip, 2, 20, 5)),
    library: list(raw.library, MAX_LIBRARY, (item) =>
      isDict(item) && typeof item.code === "string"
        ? { id: text(item.id, 40, "") || crypto.randomUUID(), name: text(item.name, 60, "Untitled"), code: item.code.slice(0, MAX_CODE) }
        : null,
    ),
  };
}

/** A link carries what is on screen: never the saved library or an unrelated draft. */
export function shareDoc(d: Doc): Partial<Doc> {
  const { mode, preset, speed, quality } = d;
  return mode === "custom"
    ? { mode, code: d.code, customValues: d.customValues, speed, quality }
    : { mode, preset, values: { ...(d.values[preset] ? { [preset]: d.values[preset] } : {}) }, speed, quality };
}

/** New colours and settings, kept away from the ends of each range where shaders tend to break down. */
export function randomValues(controls: Control[], rand: () => number = Math.random): UniformValues {
  const palette = randomPalette(controls.filter((c) => c.kind === "color").length, rand);
  let i = 0;
  return Object.fromEntries(
    controls.map((c) => {
      if (c.kind === "color") return [c.name, palette[i++]];
      const raw = c.min + (c.max - c.min) * (0.12 + rand() * 0.7);
      return [c.name, Math.round(Math.round(raw / c.step) * c.step * 1e4) / 1e4];
    }),
  );
}

/* ── Shadertoy ──────────────────────────────────── */
const MAIN_IMAGE = /\bvoid\s+mainImage\s*\(/;
export const isShadertoy = (code: string) => MAIN_IMAGE.test(code) && !/\bvoid\s+main\s*\(/.test(code);

/** Inputs this playground can't provide, so the visitor hears about them before a compile error does. */
export const shadertoyGaps = (code: string) => [
  ...new Set([...code.matchAll(/\b(iChannel\d|iChannelTime|iChannelResolution|iDate|iSampleRate|iFrameRate)\b/g)].map((m) => m[1])),
];

/** Wrap a Shadertoy "Image" tab so it runs here and in every export. */
export function fromShadertoy(code: string): string {
  const mouse = /\biMouse\b/.test(code);
  return `#version 300 es
precision highp float;
precision highp int;

uniform float u_time;
uniform vec2 u_resolution;
${mouse ? "uniform vec2 u_mouse;\n" : ""}out vec4 mk_color;

// Shadertoy inputs
#define iTime u_time
#define iGlobalTime u_time
#define iResolution vec3(u_resolution, 1.0)
#define iTimeDelta 0.0166667
#define iFrame int(u_time * 60.0)
${mouse ? "#define iMouse vec4(u_mouse * u_resolution, 0.0, 0.0)\n" : ""}
${code.trim()}

void main() {
  vec4 color = vec4(0.0, 0.0, 0.0, 1.0);
  mainImage(color, gl_FragCoord.xy);
  mk_color = vec4(color.rgb, 1.0);
}
`;
}
