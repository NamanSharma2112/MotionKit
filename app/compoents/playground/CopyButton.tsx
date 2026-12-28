"use client";

import { Check, Copy } from "lucide-react";
import { useCopy } from "./useCopy";

export default function CopyButton({ text, label = "Copy", disabled }: { text: string; label?: string; disabled?: boolean }) {
  const { state, copy } = useCopy();
  return (
    <button type="button" className="mk-btn mk-btn-ghost mk-btn-sm" onClick={() => copy(text)} disabled={disabled}>
      <span className="mk-swap" data-state={state === "copied" ? "b" : "a"}>
        <Copy size={14} className="mk-swap-a" />
        <Check size={14} className="mk-swap-b" />
      </span>
      <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Copy blocked" : label}</span>
    </button>
  );
}
