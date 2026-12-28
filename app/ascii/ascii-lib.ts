/* Saved settings and text-based exports for the ASCII animator. */

import { bool, hex, isDict, num, oneOf, text } from "../lib/playground/validate";
import { EXAMPLES, type ExampleId } from "./examples";
import { ANIMATIONS, CHAR_SETS, COLOR_MODES, isLightColor, type AsciiSettings, type CharSetKey } from "./engine";

export type Base = Omit<AsciiSettings, "playing" | "cols">;
/** cols null means "fit the stage". Uploaded images and the camera are never saved. */
export type Doc = { base: Base; cols: number | null; example: ExampleId; clip: number };

export const DEFAULT_DOC: Doc = {
  base: {
    style: "wave",
    speed: 1,
    fontScale: 0.9,
    contrast: 1.15,
    brightness: 0,
    invert: false,
    charSet: "standard",
    customChars: "@#*+-. ",
    colorMode: "original",
    tint: "#3dff9a",
    background: "#0a0a0f",
    animateSource: true,
  },
  cols: null,
  example: "orb",
  clip: 4,
};

export function parseDoc(raw: unknown): Doc {
  if (!isDict(raw)) return DEFAULT_DOC;
  const b = isDict(raw.base) ? raw.base : {};
  const d = DEFAULT_DOC.base;
  return {
    base: {
      style: oneOf(b.style, ANIMATIONS, d.style),
      speed: num(b.speed, 0.1, 3, d.speed),
      fontScale: num(b.fontScale, 0.4, 1.6, d.fontScale),
      contrast: num(b.contrast, 0.5, 2.5, d.contrast),
      brightness: num(b.brightness, -0.5, 0.5, d.brightness),
      invert: bool(b.invert, d.invert),
      charSet: oneOf(b.charSet, [...(Object.keys(CHAR_SETS) as CharSetKey[]), "custom"] as const, d.charSet),
      customChars: text(b.customChars, 64, d.customChars) || d.customChars,
      colorMode: oneOf(b.colorMode, COLOR_MODES, d.colorMode),
      tint: hex(b.tint, d.tint),
      background: hex(b.background, d.background),
      animateSource: bool(b.animateSource, d.animateSource),
    },
    cols: typeof raw.cols === "number" ? Math.round(num(raw.cols, 24, 200, 120)) : null,
    example: oneOf(raw.example, EXAMPLES.map((e) => e.id), DEFAULT_DOC.example),
    clip: Math.round(num(raw.clip, 2, 15, 4)),
  };
}

/* ── exports ────────────────────────────────────── */
/** A stretch of characters that share one colour. Blanks have color "". */
export type Run = { text: string; color: string };
export type Rows = Run[][];

/** Merge neighbouring cells of one colour. Blanks join whatever run they follow. */
export function toRuns(chars: string[], colors: string[], cols: number): Rows {
  const rows: Rows = [];
  for (let at = 0; at < chars.length; at += cols) {
    const row: Run[] = [];
    for (let x = 0; x < cols; x++) {
      const ch = chars[at + x];
      const last = row[row.length - 1];
      if (!ch) {
        if (last) last.text += " ";
        else row.push({ text: " ", color: "" });
      } else if (last && last.color === colors[at + x]) last.text += ch;
      else row.push({ text: ch, color: colors[at + x] });
    }
    const tail = row[row.length - 1];
    if (tail) tail.text = tail.text.trimEnd();
    rows.push(row.filter((r) => r.text));
  }
  return rows;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inkOn = (background: string) => (isLightColor(background) ? "#141418" : "#ececf0");
const FONT = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

export function toHtml(rows: Rows, background: string): string {
  const lines = rows.map((row) => row.map((r) => (r.color ? `<span style="color:${r.color}">${esc(r.text)}</span>` : r.text)).join(""));
  return `<pre role="img" aria-label="ASCII art" style="margin:0;padding:24px;overflow:auto;background:${background};color:${inkOn(background)};font:600 10px/1.2 ${FONT}">\n${lines.join("\n")}\n</pre>`;
}

export function toSvg(rows: Rows, background: string, cols: number): string {
  const [cw, ch] = [6, 12];
  const body = rows.flatMap((row, y) => {
    let x = 0;
    return row.map((r) => {
      const n = [...r.text].length;
      const at = x;
      x += n;
      // textLength pins the grid, whatever monospace font the viewer has.
      return r.color ? `  <text x="${at * cw}" y="${y * ch + 9}" textLength="${n * cw}" fill="${r.color}">${esc(r.text)}</text>` : "";
    });
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols * cw} ${rows.length * ch}" font-family="${FONT}" font-size="10" font-weight="600" xml:space="preserve" role="img" aria-label="ASCII art">
  <rect width="100%" height="100%" fill="${background}"/>
${body.filter(Boolean).join("\n")}
</svg>`;
}

export function toReact(rows: Rows, background: string): string {
  const palette = [...new Set(rows.flat().map((r) => r.color).filter(Boolean))];
  // One colour needs no spans, which keeps the common case readable.
  const plain = palette.length < 2;
  const data = plain ? rows.map((row) => row.map((r) => r.text).join("")) : rows.map((row) => row.map((r) => [palette.indexOf(r.color), r.text]));
  const color = palette[0] ?? inkOn(background);
  return `/* ASCII art exported from the MotionKit ASCII animator.
   Lines fade in one after another; reduced motion shows it instantly. */
${plain ? "" : `const COLORS = ${JSON.stringify(palette)};\n`}const LINES${plain ? ": string[]" : ": [color: number, text: string][][]"} = [
${data.map((l) => `  ${JSON.stringify(l)},`).join("\n")}
];

export default function AsciiArt() {
  return (
    <pre
      role="img"
      aria-label="ASCII art"
      style={{
        margin: 0,
        padding: 24,
        borderRadius: 16,
        overflow: "auto",
        background: "${background}",
        color: "${plain ? color : inkOn(background)}",
        font: "600 10px/1.2 ${FONT}",
      }}
    >
      <style>{\`
        @keyframes ascii-line-in { from { opacity: 0; transform: translateY(4px); } }
        .ascii-line { display: block; min-height: 1.2em; animation: ascii-line-in 500ms cubic-bezier(0.23, 1, 0.32, 1) both; }
        @media (prefers-reduced-motion: reduce) { .ascii-line { animation: none; } }
      \`}</style>
      {LINES.map((line, i) => (
        <span key={i} className="ascii-line" style={{ animationDelay: \`\${i * 30}ms\` }}>
          ${plain ? "{line}" : "{line.map(([color, text], j) => (\n            <span key={j} style={{ color: COLORS[color] }}>\n              {text}\n            </span>\n          ))}"}
        </span>
      ))}
    </pre>
  );
}
`;
}
