/* Code output for the canvas editor: JSX, raw SVG, a typed React component and
   an SVG that draws itself. Only visible shapes are exported, inside the
   artboard's viewBox. */

import { round, shapeToSvg, type Shape } from "./shapes";
import type { Board } from "./history";

export type CodeFormat = "jsx" | "svg" | "react" | "animated";
/** Seconds per shape, and between the start of one shape and the next. */
export type DrawOn = { duration: number; stagger: number };

const indent = (lines: string[], pad: string) => lines.map((l) => pad + l).join("\n");

export function exportCanvas(shapes: Shape[], board: Board) {
  const visible = shapes.filter((s) => !s.hidden);
  const viewBox = `0 0 ${round(board.w)} ${round(board.h)}`;
  const open = `<svg viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg"`;
  const body = (jsx: boolean, pad: string) => (visible.length ? `${indent(visible.map((s) => shapeToSvg(s, jsx)), pad)}\n` : "");

  const svg = `${open} width="${round(board.w)}" height="${round(board.h)}" fill="none">\n${body(false, "  ")}</svg>`;

  const jsx = `export default function CustomSvg() {\n  return (\n    ${open} fill="none" className="h-full w-full">\n${body(true, "      ")}    </svg>\n  );\n}`;

  const square = Math.abs(board.w - board.h) < 1e-6;
  const ratio = Math.round((board.h / board.w) * 1e4) / 1e4;
  const height = square ? "size" : `size * ${ratio}`;
  const react = [
    `import type { SVGProps } from "react";`,
    ``,
    `type Props = SVGProps<SVGSVGElement> & {`,
    `  /** Rendered width in px${square ? " (and height)" : `; height follows the ${round(board.w)}×${round(board.h)} artboard`}. */`,
    `  size?: number;`,
    `};`,
    ``,
    `export default function CustomSvg({ size = ${round(board.w)}, className, ...props }: Props) {`,
    `  return (`,
    `    <svg`,
    `      viewBox="${viewBox}"`,
    `      width={size}`,
    `      height={${height}}`,
    `      fill="none"`,
    `      xmlns="http://www.w3.org/2000/svg"`,
    `      className={className}`,
    `      {...props}`,
    `    >`,
    ...(visible.length ? [body(true, "      ").trimEnd()] : []),
    `    </svg>`,
    `  );`,
    `}`,
  ].join("\n");

  return { svg, jsx, react, count: visible.length };
}

/** An SVG file whose strokes draw themselves in, one shape after another. The
    CSS lives inside the file, so it also plays from an <img> tag. */
export function animatedSvg(shapes: Shape[], board: Board, { duration, stagger }: DrawOn) {
  const visible = shapes.filter((s) => !s.hidden);
  const body = visible.map((s, i) => {
    // Dashed strokes already use the dash pattern, and fills have no line to draw: both fade.
    const drawn = "width" in s && s.width > 0 && !("dash" in s && s.dash !== "none");
    return shapeToSvg(s, false, `${drawn ? ` pathLength="1" class="mk-draw"` : ` class="mk-fade"`} style="--i:${i}"`);
  });
  const css = `  <style>
    .mk-draw, .mk-fade { animation-delay: calc(var(--i) * var(--mk-stagger)), calc(var(--i) * var(--mk-stagger) + var(--mk-time) * 0.6); }
    .mk-draw { stroke-dasharray: 1 1.1; animation-name: mk-draw, mk-fill; animation-duration: var(--mk-time), calc(var(--mk-time) * 0.4); animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1), ease-out; animation-fill-mode: both; }
    .mk-fade { animation-name: mk-fade; animation-duration: calc(var(--mk-time) * 0.6); animation-timing-function: ease-out; animation-fill-mode: both; }
    @keyframes mk-draw { from { stroke-dashoffset: 1.01; } }
    @keyframes mk-fill { from { fill-opacity: 0; } }
    @keyframes mk-fade { from { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .mk-draw, .mk-fade { animation: none; } }
  </style>`;
  return `<svg viewBox="0 0 ${round(board.w)} ${round(board.h)}" xmlns="http://www.w3.org/2000/svg" width="${round(board.w)}" height="${round(board.h)}" fill="none" style="--mk-time:${round(duration)}s;--mk-stagger:${round(stagger)}s">\n${css}\n${body.map((l) => `  ${l}`).join("\n")}\n</svg>`;
}

/* Markup for just these shapes (the system clipboard gets this on copy). */
export function snippetSvg(shapes: Shape[], board: Board) {
  return exportCanvas(shapes, board).svg;
}
