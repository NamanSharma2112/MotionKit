"use client";

/* "Image to SVG" and "ASCII pattern" modes. They share the uploaded image and
   the large stage; each has its own controls and code output. */

import { useDeferredValue, useMemo, useState } from "react";
import { Lightbulb, PenTool, TriangleAlert } from "lucide-react";
import { Chips, Range, Toggle } from "../compoents/playground/controls";
import { loadImage } from "../lib/playground/download";
import CodePanel from "./CodePanel";
import { Dropzone } from "./controls";
import { canvasStore, parseDoc } from "./history";
import { importSvg } from "./importSvg";
import { ASCII_FILTER_DEFS, asciiToSvg, CELL, layersToSvg, pixelsToAscii, sampleImage, vectorize, type AsciiFilter, type VecStyle } from "./imageToSvg";

type CodeMode = "jsx" | "svg";
type Output = { width: number; height: number; svg: string; jsx: string; badge: string };

/** Halftone and triangle draw a shape per cell, so their files grow fastest. */
const MAX_CELLS: Record<VecStyle, number> = { trace: 320, pixel: 120, halftone: 80, triangle: 80 };

const indent = (s: string, pad: string) => s.replace(/^/gm, pad);
const kb = (n: number) => (n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

function wrap(name: string, width: number, height: number, attrs: [svg: string, jsx: string], body: [svg: string, jsx: string], badge: string): Output {
  const open = `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg"`;
  return {
    width,
    height,
    badge,
    svg: `${open} width="${width}" height="${height}"${attrs[0]}>\n${indent(body[0], "  ")}\n</svg>`,
    jsx: `export default function ${name}() {\n  return (\n    ${open} className="h-full w-full"${attrs[1]}>\n${indent(body[1], "      ")}\n    </svg>\n  );\n}`,
  };
}

export default function ImageModes({ mode, active, onEdit }: { mode: "vectorizer" | "ascii"; active: boolean; onEdit: () => void }) {
  const [codeMode, setCodeMode] = useState<CodeMode>("jsx");
  const [image, setImage] = useState<{ img: HTMLImageElement; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [style, setStyle] = useState<VecStyle>("trace");
  const [resolution, setResolution] = useState(180);
  const [colors, setColors] = useState(8);
  const [smooth, setSmooth] = useState(60);
  const [detail, setDetail] = useState(80);
  const [filter, setFilter] = useState<AsciiFilter>("none");
  const [columns, setColumns] = useState(90);
  const [invert, setInvert] = useState(false);
  const [rounding, setRounding] = useState(0);
  const [opacity, setOpacity] = useState(100);

  const load = async (file: File) => {
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      if (!img.naturalWidth || !img.naturalHeight) throw new Error("no size");
      setImage({ img, name: file.name });
      setError(null);
    } catch {
      setError(`“${file.name}” couldn’t be read as an image. Try a PNG, JPG, GIF or WebP.`);
    } finally {
      // The decoded image stays usable once the URL is gone.
      URL.revokeObjectURL(url);
    }
  };

  // Heavy work follows the sliders without blocking them.
  const settings = useMemo(
    () => ({ mode, style, resolution, colors, smooth, detail, filter, columns, invert, rounding, opacity }),
    [mode, style, resolution, colors, smooth, detail, filter, columns, invert, rounding, opacity],
  );
  const s = useDeferredValue(settings);
  const output = useMemo<Output | null>(() => {
    if (!active || !image) return null;
    if (s.mode === "vectorizer") {
      const px = sampleImage(image.img, Math.min(s.resolution, MAX_CELLS[s.style]));
      if (!px) return null;
      const layers = vectorize(px, s);
      const crisp = s.style === "pixel";
      const out = wrap("VectorSvg", px.w * CELL, px.h * CELL, ["", ""], [layersToSvg(layers, false, crisp), layersToSvg(layers, true, crisp)], "");
      return { ...out, badge: `${layers.length} ${layers.length === 1 ? "path" : "paths"} · ${kb(out.svg.length)}` };
    }
    const px = sampleImage(image.img, s.columns, 0.6);
    if (!px) return null;
    const rows = pixelsToAscii(px, s.invert);
    const [width, height] = [px.w * 6, px.h * 10];
    // Ids carry their settings, so two exports on one page only share an id when the definition is the same.
    const [fid, cid] = [`ascii-${s.filter}`, `ascii-round-${width}-${height}-${s.rounding}`];
    const defs = [
      s.filter !== "none" ? `<filter id="${fid}">${ASCII_FILTER_DEFS[s.filter]}</filter>` : "",
      s.rounding > 0 ? `<clipPath id="${cid}"><rect width="${width}" height="${height}" rx="${s.rounding}" /></clipPath>` : "",
    ].filter(Boolean);
    const body = (jsx: boolean) => {
      const a = (camel: string, kebab: string, v: string | number) => ` ${jsx ? camel : kebab}="${v}"`;
      const g =
        a("fontFamily", "font-family", "ui-monospace, Menlo, Consolas, monospace") +
        a("fontSize", "font-size", 10) +
        ` fill="currentColor"` +
        (s.filter !== "none" ? ` filter="url(#${fid})"` : "") +
        (s.rounding > 0 ? a("clipPath", "clip-path", `url(#${cid})`) : "") +
        (s.opacity < 100 ? ` opacity="${s.opacity / 100}"` : "");
      return `${defs.length ? `<defs>\n${indent(defs.join("\n"), "  ")}\n</defs>\n` : ""}<g${g}>\n${indent(asciiToSvg(rows), "  ")}\n</g>`;
    };
    const out = wrap("AsciiSvg", width, height, ["", ""], [body(false), body(true)], "");
    return { ...out, badge: `${px.w} × ${px.h} characters · ${kb(out.svg.length)}` };
  }, [active, image, s]);

  const editInCanvas = () => {
    if (!output) return;
    try {
      const { shapes, board } = importSvg(output.svg);
      canvasStore.set(parseDoc({ shapes, board }));
      onEdit();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div hidden={!active}>
      <div className="svg-workspace">
        <div className="mk-canvas svg-stage w-full select-none">
          {output && (
            <div
              className="pointer-events-none absolute inset-0 p-4 text-mk-text sm:p-8 [&>svg]:h-full [&>svg]:w-full"
              // Built above from numbers, palette colours and a fixed character set; nothing from the file itself.
              dangerouslySetInnerHTML={{ __html: output.svg }}
            />
          )}
          {!image && (
            <div className="absolute inset-0 grid place-items-center p-6">
              <div className="w-full max-w-[380px]">
                <Dropzone onFile={load} hint="PNG, JPG, GIF or WebP. Drop it here or click." />
              </div>
            </div>
          )}
          <div className="pointer-events-none absolute left-3 top-3 flex gap-2">
            {image && (
              <span className="mk-badge max-w-[220px]">
                <span className="min-w-0 truncate">{image.name}</span>
              </span>
            )}
          </div>
          <div className="pointer-events-none absolute right-3 top-3">{output && <span className="mk-badge">{output.badge}</span>}</div>
        </div>

        <div className="svg-side">
          <section className="mk-panel flex flex-col gap-5">
            <h2 className="mk-panel-title">{mode === "vectorizer" ? "Vectorizer" : "ASCII pattern"}</h2>
            <Dropzone onFile={load} fileName={image?.name} hint={mode === "vectorizer" ? "Logos and flat art trace best" : "Brightness becomes characters"} />
            {error && (
              <div className="mk-tip" role="status">
                <TriangleAlert size={15} className="mt-px shrink-0 text-mk-text" />
                <span>{error}</span>
              </div>
            )}
            {mode === "vectorizer" ? (
              <>
                <Chips<VecStyle>
                  label="Style"
                  value={style}
                  onChange={setStyle}
                  options={[
                    { value: "trace", label: "Trace" },
                    { value: "pixel", label: "Pixel" },
                    { value: "halftone", label: "Halftone" },
                    { value: "triangle", label: "Triangle" },
                  ]}
                />
                <Range label="Resolution" value={Math.min(resolution, MAX_CELLS[style])} onChange={setResolution} min={16} max={MAX_CELLS[style]} unit=" cells" />
                <Range label="Colours" value={colors} onChange={setColors} min={2} max={24} unit="" />
                {style === "trace" && (
                  <>
                    <Range label="Smoothing" value={smooth} onChange={setSmooth} min={0} max={100} unit="%" />
                    <Range label="Small details" value={detail} onChange={setDetail} min={0} max={100} unit="%" />
                    <button type="button" className="mk-btn mk-btn-ghost mk-btn-sm justify-center" onClick={editInCanvas} disabled={!output} title="Replaces the drawing in the canvas editor. Undo brings it back.">
                      <PenTool size={14} /> Edit in canvas
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                <Range label="Columns" value={columns} onChange={setColumns} min={30} max={160} unit="" />
                <Toggle label="Invert" checked={invert} onChange={setInvert} />
                <Chips<AsciiFilter>
                  label="SVG filter"
                  value={filter}
                  onChange={setFilter}
                  options={(["none", "grayscale", "sepia", "blur", "invert"] as const).map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))}
                />
                <Range label="Corner radius" value={rounding} onChange={setRounding} min={0} max={200} />
                <Range label="Opacity" value={opacity} onChange={setOpacity} min={10} max={100} unit="%" />
              </>
            )}
          </section>
          <div className="mk-tip">
            <Lightbulb size={16} className="mt-0.5 shrink-0 text-mk-accent" />
            <p className="m-0">
              {mode === "vectorizer" ? (
                <>
                  <strong>One path per colour.</strong> Fewer colours and a lower resolution make a smaller file. For a logo, start with 2 to 4 colours.
                </>
              ) : (
                <>
                  <strong>Text as texture.</strong> The characters use currentColor, so the pattern follows your text colour in light and dark themes.
                </>
              )}
            </p>
          </div>
        </div>
      </div>

      <CodePanel
        formats={[
          { value: "jsx", label: "React" },
          { value: "svg", label: "SVG" },
        ]}
        format={codeMode}
        onFormat={setCodeMode}
        code={output ? output[codeMode] : "// Upload an image to generate the SVG"}
        rawSvg={output?.svg ?? ""}
        size={{ w: output?.width ?? 1, h: output?.height ?? 1 }}
        fileName={`motionkit-${mode === "ascii" ? "ascii" : "vector"}.svg`}
      />
    </div>
  );
}
