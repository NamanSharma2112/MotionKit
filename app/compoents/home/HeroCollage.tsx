"use client";

import React, { useRef } from "react";
import { LayoutGroup, useInView } from "framer-motion";
import { catalogBySlug } from "./catalog";

type Tile = {
  slug: string;
  label: string;
  meta?: string;
  height: number;
  scale?: number;
};

/* Five columns of live widgets. The outer columns bleed off-screen and fade,
   the way a dashboard collage does; each column is nudged vertically so the
   rows never line up into a plain grid. */
const columns: { offset: number; tiles: Tile[] }[] = [
  {
    offset: 56,
    tiles: [
      { slug: "layer-stack", label: "Layer stack", height: 260, scale: 0.78 },
      { slug: "avatar-group", label: "Avatar group", height: 200, scale: 0.86 },
    ],
  },
  {
    offset: 0,
    tiles: [
      { slug: "keycaps", label: "Keycaps", meta: "press ⌘ ⇧ K", height: 220, scale: 0.72 },
      { slug: "reorder-list", label: "Reorder list", height: 270, scale: 0.86 },
      { slug: "like-button", label: "Like button", height: 130 },
    ],
  },
  {
    offset: 28,
    tiles: [
      { slug: "dock", label: "Magnifying dock", meta: "1.6x", height: 150, scale: 0.8 },
      { slug: "dot-globe", label: "Dot globe", meta: "canvas", height: 310, scale: 0.92 },
      { slug: "slide-to-confirm", label: "Slide to confirm", height: 130, scale: 0.86 },
    ],
  },
  {
    offset: 0,
    tiles: [
      { slug: "rolling-price", label: "Rolling price", meta: "spring", height: 250, scale: 0.95 },
      { slug: "dynamic-island", label: "Dynamic island", meta: "click it", height: 170, scale: 0.76 },
      { slug: "elastic-slider", label: "Elastic slider", height: 170, scale: 0.86 },
    ],
  },
  {
    offset: 64,
    tiles: [
      { slug: "coin-flip", label: "Coin flip", height: 280, scale: 0.75 },
      { slug: "magnetic-button", label: "Magnetic button", height: 210, scale: 0.7 },
    ],
  },
];

export default function HeroCollage() {
  const root = useRef<HTMLDivElement>(null);
  // Rendered on the server, then unmounted while scrolled out of sight.
  const inView = useInView(root, { margin: "120px 0px", initial: true });
  let order = 0;
  return (
    // LayoutGroup namespaces layoutIds so these copies never trade letters
    // with the same components further down the page.
    <LayoutGroup id="hero">
    <div ref={root} className="mk-collage" aria-label="Live component previews">
      <div className="mk-collage-track">
        {columns.map((col, ci) => (
          <div key={ci} className="mk-collage-col" style={{ paddingTop: col.offset }}>
            {col.tiles.map((t) => {
              const item = catalogBySlug[t.slug];
              const d = order++ * 18;
              return (
                <div
                  key={t.slug}
                  className="mk-tile mk-rise"
                  style={{ height: t.height, "--d": `${120 + d}ms` } as React.CSSProperties}
                >
                  <div className="mk-tile-head">
                    <span>{t.label}</span>
                    {t.meta && <span className="mk-tile-meta">{t.meta}</span>}
                  </div>
                  <div className="mk-tile-body">
                    <div
                      className="mk-card-stage"
                      style={t.scale ? { transform: `scale(${t.scale})` } : undefined}
                    >
                      {inView && item.render(item.props)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
    </LayoutGroup>
  );
}
