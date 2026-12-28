"use client";

import { useState, type ReactNode } from "react";
import { Download, ImageDown } from "lucide-react";
import CopyButton from "../compoents/playground/CopyButton";
import SegmentedTabs from "../compoents/ui/SegmentedTabs";
import { downloadBlob, downloadText, rasterizeSvg } from "../lib/playground/download";

/** Past this many characters the panel shows the start; copy and download still give all of it. */
const SHOWN = 60_000;

/* Code output under each studio mode: format tabs, copy, .svg and .png downloads. */
export default function CodePanel<F extends string>({
  formats,
  format,
  onFormat,
  code,
  rawSvg,
  size,
  fileName,
  note,
  children,
}: {
  formats: { value: F; label: string }[];
  format: F;
  onFormat: (f: F) => void;
  code: string;
  rawSvg: string;
  /** Natural size in px, for the PNG. */
  size: { w: number; h: number };
  fileName: string;
  note?: string;
  children?: ReactNode;
}) {
  const [scale, setScale] = useState(2);
  const [error, setError] = useState(false);
  // Browsers refuse canvases much larger than this.
  const factor = Math.min(scale, 8192 / Math.max(size.w, size.h));
  const png = async () => {
    setError(false);
    try {
      downloadBlob(await rasterizeSvg(rawSvg, size.w * factor, size.h * factor), fileName.replace(/\.svg$/, ".png"));
    } catch {
      setError(true);
    }
  };
  return (
    <section className="mk-panel mt-5" aria-label="Code">
      <div className="mk-panel-head flex-wrap">
        <div className="flex flex-wrap items-center gap-3 [&_.mk-tabs-wrap]:mb-0!">
          <h2 className="mk-panel-title">Code</h2>
          <SegmentedTabs label="Output format" size="sm" value={format} onChange={onFormat} items={formats} />
          {note && <span className="text-[12px] text-mk-faint">{note}</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CopyButton text={code} label="Copy code" disabled={!rawSvg} />
          <span className="flex items-center gap-1">
            <button type="button" className="mk-btn mk-btn-ghost mk-btn-sm" onClick={png} disabled={!rawSvg} title={`${Math.round(size.w * factor)} × ${Math.round(size.h * factor)} px`}>
              <ImageDown size={14} /> PNG
            </button>
            <select className="mk-input h-8! w-auto! py-0!" aria-label="PNG scale" value={scale} onChange={(e) => setScale(Number(e.target.value))}>
              {[1, 2, 4, 8].map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </span>
          <button type="button" className="mk-btn mk-btn-primary mk-btn-sm" onClick={() => downloadText(rawSvg, fileName, "image/svg+xml")} disabled={!rawSvg}>
            <Download size={14} /> Download .svg
          </button>
        </div>
      </div>
      {error && (
        <p role="status" className="mb-3 mt-0 text-[12.5px] text-mk-text">
          The browser couldn’t draw that PNG. Try a smaller scale.
        </p>
      )}
      {children}
      <pre tabIndex={0} className="mk-code max-h-[360px]">
        <code>{code.length > SHOWN ? `${code.slice(0, SHOWN)}\n… ${(code.length - SHOWN).toLocaleString("en")} more characters. Copy or download for all of it.` : code}</code>
      </pre>
    </section>
  );
}
