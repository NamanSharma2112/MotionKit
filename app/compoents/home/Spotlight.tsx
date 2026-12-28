"use client";

import { useCallback, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { Copy, SlidersHorizontal, Sparkles } from "lucide-react";
import { catalogBySlug } from "./catalog";
import SegmentedTabs from "../ui/SegmentedTabs";
import { SwapIcon, TweakBridge, useCopy, useNear, useTweakedProps } from "./preview";
import { aiPrompt } from "./snippets";
import { loadSource } from "./source";
import { setActiveTweak } from "./tweak-store";

const tabs = [
  { slug: "dice-roll", label: "Dice", hint: "Click to roll", scale: 1.5 },
  { slug: "dot-globe", label: "Globe", hint: "Drag it, then let go", scale: 1.3 },
  { slug: "ring-gallery", label: "Ring gallery", hint: "Throw the ring", scale: 1.15 },
  { slug: "gooey-search", label: "Gooey search", hint: "Click the icon", scale: 1.3 },
  { slug: "stacked-cards", label: "Stacked cards", hint: "Drag the top card", scale: 0.8 },
  { slug: "cover-flow", label: "Cover flow", hint: "Drag, click or use the arrow keys", scale: 1.15 },
];

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export default function Spotlight() {
  const [active, setActive] = useState(0);
  const [replayKey, setReplayKey] = useState(0);
  const reduceMotion = useReducedMotion();
  const { copied, copy } = useCopy();
  const stage = useRef<HTMLDivElement>(null);
  const inView = useNear(stage);

  const tab = tabs[active];
  const item = catalogBySlug[tab.slug];
  const tweakId = `spotlight:${item.slug}`;
  const { tweaking, onProps, props, changed } = useTweakedProps(item, tweakId);
  const replay = useCallback(() => setReplayKey((k) => k + 1), []);

  const switchTab = (i: number) => {
    // Keep tweaking across tabs: hand the panel to the newly selected component.
    if (tweaking) setActiveTweak(`spotlight:${tabs[i].slug}`);
    setActive(i);
  };

  return (
    <section className="mk-section" id="spotlight">
      <div className="mk-section-head">
        <h2 className="mk-h2">Interactions worth playing with</h2>
        <p className="mk-lead">
          Springs you can interrupt, filters that melt, cards that lean. Pick one, poke at it, then
          tune it live.
        </p>
      </div>

      <SegmentedTabs
        label="Featured components"
        items={tabs.map((t, i) => ({ value: String(i), label: t.label }))}
        value={String(active)}
        onChange={(v) => switchTab(Number(v))}
      />

      <div ref={stage} className="mk-stage" role="tabpanel" aria-label={item.title} data-tweaking={tweaking}>
        {tweaking && item.tweak && (
          <TweakBridge key={item.slug} id={tweakId} item={item} onProps={onProps} onReplay={replay} />
        )}
        <LayoutGroup id="spotlight">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={tab.slug}
              className="mk-stage-inner"
              initial={{ opacity: 0, filter: "blur(6px)", transform: reduceMotion ? "none" : "scale(0.97)" }}
              animate={{ opacity: 1, filter: "blur(0px)", transform: "scale(1)" }}
              exit={{ opacity: 0, filter: "blur(6px)", transition: { duration: 0.15 } }}
              transition={{ duration: 0.3, ease: EASE_OUT }}
            >
              <div key={replayKey} className="mk-card-stage" style={{ transform: `scale(${tab.scale})` }}>
                {inView && item.render(props)}
              </div>
            </motion.div>
          </AnimatePresence>
        </LayoutGroup>

        <div className="mk-stage-bar">
          <div>
            <p className="mk-stage-title">{item.title}</p>
            <p className="mk-stage-hint">{tab.hint}</p>
          </div>
          <div className="mk-stage-actions">
            {item.tweak && (
              <button
                type="button"
                className="mk-btn mk-btn-ghost mk-btn-sm"
                data-active={tweaking}
                aria-pressed={tweaking}
                aria-label={tweaking ? "Done" : "Tweak"}
                onClick={() => setActiveTweak(tweaking ? null : tweakId)}
              >
                <SlidersHorizontal size={14} />
                {tweaking ? "Done" : "Tweak"}
              </button>
            )}
            <button
              type="button"
              className="mk-btn mk-btn-ghost mk-btn-sm"
              aria-label={copied === "prompt" ? "Copied" : "Copy AI prompt"}
              onClick={() => copy("prompt", loadSource(item.slug).then((code) => aiPrompt(item, code, props, changed)))}
            >
              <SwapIcon on={copied === "prompt"} icon={<Sparkles size={14} />} />
              <span className="mk-hide-sm">{copied === "prompt" ? "Copied" : "Copy AI prompt"}</span>
            </button>
            <button
              type="button"
              className="mk-btn mk-btn-ghost mk-btn-sm"
              aria-label={copied === "code" ? "Copied" : "Copy code"}
              onClick={() => copy("code", loadSource(item.slug))}
            >
              <SwapIcon on={copied === "code"} icon={<Copy size={14} />} />
              <span className="mk-hide-sm">{copied === "code" ? "Copied" : "Copy code"}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
