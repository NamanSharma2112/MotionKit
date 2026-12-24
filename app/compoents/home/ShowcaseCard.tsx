"use client";

import Link from "next/link";
import { memo, useCallback, useRef, useState } from "react";
import { LayoutGroup } from "framer-motion";
import { Copy, RotateCcw, SlidersHorizontal, Sparkles } from "lucide-react";
import type { CatalogItem } from "./catalog";
import { componentHref } from "../site";
import { PreviewSkeleton } from "../ui/Skeleton";
import { SwapIcon, TweakBridge, useCopy, useNear, useTweakedProps } from "./preview";
import { aiPrompt, usageSnippet } from "./snippets";
import { loadSource, prefetchSource } from "./source";
import { setActiveTweak } from "./tweak-store";

function ShowcaseCard({ item }: { item: CatalogItem }) {
  const ref = useRef<HTMLElement>(null);
  // Demos mount as they approach the viewport and unmount once they are well
  // past it, so nothing off screen keeps animating.
  const near = useNear(ref);
  const [replayKey, setReplayKey] = useState(0);
  const { copied, copy } = useCopy();

  const tweakId = `grid:${item.slug}`;
  const { tweaking, onProps, props, changed } = useTweakedProps(item, tweakId);
  const replay = useCallback(() => setReplayKey((k) => k + 1), []);
  const usage = tweaking ? usageSnippet(item, props) : "";

  return (
    <article
      ref={ref}
      id={item.slug}
      className="mk-card"
      data-tweaking={tweaking}
      onPointerEnter={() => prefetchSource(item.slug)}
    >
      {tweaking && item.tweak && (
        <TweakBridge id={tweakId} item={item} onProps={onProps} onReplay={replay} />
      )}

      <div className="mk-card-preview">
        {near || tweaking ? (
          // Namespaced so shared layout ids never cross between cards.
          <LayoutGroup id={tweakId}>
            <div
              key={replayKey}
              className="mk-card-stage"
              style={item.scale ? { transform: `scale(${item.scale})` } : undefined}
            >
              {item.render(props)}
            </div>
          </LayoutGroup>
        ) : (
          <PreviewSkeleton />
        )}

        <div className="mk-card-actions">
          {item.replay && (
            <button
              type="button"
              className="mk-icon-btn"
              onClick={replay}
              aria-label={`Replay ${item.title}`}
              title="Replay"
            >
              <RotateCcw size={14} />
            </button>
          )}
          {item.tweak && (
            <button
              type="button"
              className="mk-icon-btn"
              onClick={() => setActiveTweak(tweaking ? null : tweakId)}
              aria-pressed={tweaking}
              aria-label={`${tweaking ? "Stop tweaking" : "Tweak"} ${item.title}`}
              title={tweaking ? "Stop tweaking" : "Tweak values"}
              data-active={tweaking}
            >
              <SlidersHorizontal size={14} />
            </button>
          )}
          <button
            type="button"
            className="mk-icon-btn"
            onClick={() => copy("prompt", loadSource(item.slug).then((code) => aiPrompt(item, code, props, changed)))}
            aria-label={copied === "prompt" ? "Copied AI prompt" : `Copy AI prompt for ${item.title}`}
            title="Copy AI prompt"
            data-copied={copied === "prompt"}
          >
            <SwapIcon on={copied === "prompt"} icon={<Sparkles size={14} />} />
          </button>
          <button
            type="button"
            className="mk-icon-btn"
            onClick={() => copy("code", loadSource(item.slug))}
            aria-label={copied === "code" ? "Copied" : `Copy ${item.title} code`}
            title="Copy code"
            data-copied={copied === "code"}
          >
            <SwapIcon on={copied === "code"} icon={<Copy size={14} />} />
          </button>
        </div>
      </div>

      <div className="mk-card-body">
        <h3 className="mk-card-title">
          <Link href={componentHref(item.slug)} prefetch={false}>
            {item.title}
          </Link>
          {item.isNew && <span className="mk-new">New</span>}
        </h3>
        <p className="mk-card-desc">{item.description}</p>
        {tweaking && (
          <div className="mk-usage">
            <pre>{usage}</pre>
            <button
              type="button"
              className="mk-icon-btn mk-usage-copy"
              onClick={() => copy("usage", usage)}
              aria-label={copied === "usage" ? "Copied usage" : "Copy usage"}
              title="Copy usage"
              data-copied={copied === "usage"}
            >
              <SwapIcon on={copied === "usage"} icon={<Copy size={13} />} />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

export default memo(ShowcaseCard);
