"use client";

import { useState, type ReactNode } from "react";
import { Download } from "lucide-react";
import SegmentedTabs from "../ui/SegmentedTabs";
import { downloadText } from "../../lib/playground/download";
import CopyButton from "./CopyButton";
import "./playground.css";

export type CodeFormat = {
  id: string;
  label: string;
  /** Built on demand so hidden formats cost nothing. */
  code: () => string;
  file: string;
  mime?: string;
  wrap?: boolean;
  note?: ReactNode;
};

/** Code panel with one tab per export format, copy and download. */
export default function CodeOutput({ title = "Code", formats, children }: { title?: string; formats: CodeFormat[]; children?: ReactNode }) {
  const [id, setId] = useState(formats[0].id);
  const active = formats.find((f) => f.id === id) ?? formats[0];
  const code = active.code();
  return (
    <section className="mk-panel" aria-label={title}>
      <div className="mk-panel-head flex-wrap">
        <div className="mk-code-tabs">
          <SegmentedTabs label="Output format" size="sm" value={active.id} onChange={setId} items={formats.map((f) => ({ value: f.id, label: f.label }))} />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="mk-icon-btn"
            onClick={() => downloadText(code, active.file, active.mime)}
            aria-label={`Download ${active.file}`}
            title={`Download ${active.file}`}
          >
            <Download size={14} />
          </button>
          <CopyButton text={code} label={`Copy ${active.label}`} />
        </div>
      </div>
      <pre tabIndex={0} className={`mk-code max-h-[300px] ${active.wrap ? "whitespace-pre-wrap! [overflow-wrap:anywhere]" : ""}`}>
        <code>{code}</code>
      </pre>
      {active.note && <p className="mb-0 mt-3 text-[12.5px] leading-relaxed text-mk-muted">{active.note}</p>}
      {children}
    </section>
  );
}
