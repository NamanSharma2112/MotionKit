"use client";

import { Copy } from "lucide-react";
import { SwapIcon, useCopy } from "../home/preview";

export default function CodeBlock({ code, html }: { code: string; html?: string }) {
  const { copied, copy } = useCopy();
  return (
    <div className="mk-block">
      <pre tabIndex={0}>
        {html ? <code dangerouslySetInnerHTML={{ __html: html }} /> : <code>{code}</code>}
      </pre>
      <button
        type="button"
        className="mk-icon-btn"
        onClick={() => copy("block", code)}
        aria-label={copied ? "Copied" : "Copy"}
        data-copied={!!copied}
      >
        <SwapIcon on={!!copied} icon={<Copy size={14} />} />
      </button>
    </div>
  );
}
