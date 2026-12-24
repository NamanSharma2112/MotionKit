"use client";

import { useCallback, useRef, useState } from "react";
import { LayoutGroup, useInView } from "framer-motion";
import { Copy, RotateCcw, SlidersHorizontal, Sparkles } from "lucide-react";
import { catalogBySlug } from "../home/catalog";
import { SwapIcon, TweakBridge, useCopy, useTweakedProps } from "../home/preview";
import { aiPrompt, usageSnippet } from "../home/snippets";
import { setActiveTweak } from "../home/tweak-store";
import SegmentedTabs from "../ui/SegmentedTabs";

type View = "preview" | "code";

/* The top of a component page: live preview or source, with the actions that
   apply to both. */
export default function ComponentDemo({ slug, code, html }: { slug: string; code: string; html: string }) {
  const item = catalogBySlug[slug];
  const [view, setView] = useState<View>("preview");
  const [replayKey, setReplayKey] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const inView = useInView(stage, { margin: "200px 0px", initial: true });
  const { copied, copy } = useCopy();
  const tweakId = `page:${slug}`;
  const { tweaking, onProps, props, changed } = useTweakedProps(item, tweakId);
  const replay = useCallback(() => setReplayKey((k) => k + 1), []);
  const usage = usageSnippet(item, props);

  return (
    <div className="mk-demo">
      {tweaking && item.tweak && (
        <TweakBridge id={tweakId} item={item} onProps={onProps} onReplay={replay} />
      )}
      <div className="mk-demo-bar">
        <SegmentedTabs<View>
          size="sm"
          label="View"
          items={[
            { value: "preview", label: "Preview" },
            { value: "code", label: "Code" },
          ]}
          value={view}
          onChange={(v) => {
            setView(v);
            if (v === "code") setActiveTweak(null);
          }}
        />
        <div className="mk-stage-actions">
          {view === "preview" && (
            <button type="button" className="mk-icon-btn" onClick={replay} aria-label="Replay" title="Replay">
              <RotateCcw size={14} />
            </button>
          )}
          {view === "preview" && item.tweak && (
            <button
              type="button"
              className="mk-btn mk-btn-ghost mk-btn-sm"
              data-active={tweaking}
              aria-pressed={tweaking}
              aria-label={tweaking ? "Done tweaking" : "Tweak"}
              onClick={() => setActiveTweak(tweaking ? null : tweakId)}
            >
              <SlidersHorizontal size={14} />
              <span className="mk-hide-sm">{tweaking ? "Done" : "Tweak"}</span>
            </button>
          )}
          <button
            type="button"
            className="mk-btn mk-btn-ghost mk-btn-sm"
            aria-label="Copy AI prompt"
            onClick={() => copy("prompt", aiPrompt(item, code, props, changed))}
          >
            <SwapIcon on={copied === "prompt"} icon={<Sparkles size={14} />} />
            <span className="mk-hide-sm">{copied === "prompt" ? "Copied" : "AI prompt"}</span>
          </button>
          <button
            type="button"
            className="mk-btn mk-btn-primary mk-btn-sm"
            aria-label="Copy code"
            onClick={() => copy("code", code)}
          >
            <SwapIcon on={copied === "code"} icon={<Copy size={14} />} />
            <span className="mk-hide-sm">{copied === "code" ? "Copied" : "Copy code"}</span>
          </button>
        </div>
      </div>

      {view === "preview" ? (
        <div className="mk-demo-stage" ref={stage}>
          {inView && (
            <LayoutGroup id={tweakId}>
              <div
                key={replayKey}
                className="mk-card-stage"
                style={{ "--stage": item.stageScale ?? Math.min(1.3, (item.scale ?? 1) * 1.4) } as React.CSSProperties}
              >
                {item.render(props)}
              </div>
            </LayoutGroup>
          )}
        </div>
      ) : (
        <pre className="mk-source" tabIndex={0}>
          <code dangerouslySetInnerHTML={{ __html: html }} />
        </pre>
      )}

      {tweaking && (
        <div className="mk-usage mk-demo-usage">
          <pre>{usage}</pre>
          <button
            type="button"
            className="mk-icon-btn mk-usage-copy"
            onClick={() => copy("usage", usage)}
            aria-label={copied === "usage" ? "Copied usage" : "Copy usage"}
            data-copied={copied === "usage"}
          >
            <SwapIcon on={copied === "usage"} icon={<Copy size={13} />} />
          </button>
        </div>
      )}
    </div>
  );
}
