"use client";

import type { ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { useCopy } from "../compoents/home/preview";
import { loadSource, prefetchSource } from "../compoents/home/source";

/* A large homepage-style card: live preview on top, title, description and a
   copy button underneath. */
export default function TemplateCard({
  id,
  title,
  description,
  tags,
  previewClassName = "",
  children,
}: {
  id: string;
  title: string;
  description: string;
  tags?: string[];
  previewClassName?: string;
  children: ReactNode;
}) {
  const { copied: copiedKey, copy } = useCopy();
  const copied = copiedKey !== null;

  return (
    <article id={id} className="mk-card" onPointerEnter={() => prefetchSource(id)}>
      <div className={`mk-card-preview ${previewClassName}`} style={{ height: "auto" }}>
        {children}
      </div>

      <div className="mk-card-body flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2 className="mk-card-title" style={{ fontSize: 16 }}>{title}</h2>
          <p className="mk-card-desc max-w-[560px]">{description}</p>
          {tags && tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <span key={t} className="mk-badge">
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
        <button
          type="button"
          className="mk-btn mk-btn-ghost mk-btn-sm shrink-0 self-start sm:self-auto"
          onClick={() => copy("code", loadSource(id))}
          aria-label={copied ? "Copied" : `Copy code for ${title}`}
        >
          <span className="mk-swap" data-state={copied ? "b" : "a"}>
            <Copy size={14} className="mk-swap-a" />
            <Check size={14} className="mk-swap-b" />
          </span>
          {copied ? "Copied" : "Copy code"}
        </button>
      </div>
    </article>
  );
}
