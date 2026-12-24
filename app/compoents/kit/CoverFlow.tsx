"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";

export type Cover = { title: string; subtitle?: string; image?: string; background?: string };

const DEFAULT_COVERS: Cover[] = [
  { title: "Night Drive", subtitle: "Halogen", background: "radial-gradient(circle at 50% 120%,#f97316 0 35%,transparent 36%),repeating-linear-gradient(0deg,#1e1b4b 0 10px,#312e81 10px 20px)" },
  { title: "Paper Birds", subtitle: "Mira Lune", background: "conic-gradient(from 210deg at 60% 45%,#fef3c7 0 70deg,#fca5a5 70deg 150deg,#fde68a 150deg 240deg,#f87171 240deg)" },
  { title: "Low Tide", subtitle: "Coastal Set", background: "repeating-radial-gradient(circle at 20% 90%,#0f766e 0 14px,#99f6e4 14px 28px)" },
  { title: "Signal", subtitle: "Oto", background: "repeating-linear-gradient(90deg,#facc15 0 12px,#18181b 12px 24px)" },
  { title: "Soft Machine", subtitle: "Ada Voss", background: "radial-gradient(circle at 30% 30%,#fff 0 12%,transparent 13%),radial-gradient(circle at 70% 65%,#111827 0 24%,transparent 25%),#e879f9" },
  { title: "Field Notes", subtitle: "Juniper", background: "repeating-conic-gradient(#166534 0 25%,#bbf7d0 0 50%) 0 0/48px 48px" },
  { title: "Afterglow", subtitle: "Sel", background: "linear-gradient(180deg,#fb7185,#fbbf24 55%,#1f2937 56%)" },
];

export default function CoverFlow({
  covers = DEFAULT_COVERS,
  size = 168,
  angle = 58,
  spacing = 46,
  visualDuration = 0.45,
  bounce = 0.12,
  onChange,
}: {
  covers?: Cover[];
  /** Cover edge length in pixels. */
  size?: number;
  /** How far side covers turn away, in degrees. */
  angle?: number;
  /** Distance between side covers, in pixels. */
  spacing?: number;
  /** Seconds a move appears to take. */
  visualDuration?: number;
  /** Springiness, 0 to 1. */
  bounce?: number;
  onChange?: (index: number) => void;
}) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(Math.floor(covers.length / 2));

  const go = (next: number) => {
    const clamped = Math.max(0, Math.min(covers.length - 1, next));
    if (clamped === index) return;
    setIndex(clamped);
    onChange?.(clamped);
  };

  return (
    <motion.div
      role="group"
      aria-roledescription="carousel"
      aria-label="Covers"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        go(index + (e.key === "ArrowRight" ? 1 : -1));
      }}
      onPanEnd={(_, info) => {
        const thrown = info.offset.x + info.velocity.x * 0.15;
        if (Math.abs(thrown) > 24) go(index - Math.round(thrown / (spacing * 1.6)) || index - Math.sign(thrown));
      }}
      className="flex w-[34rem] max-w-full cursor-grab touch-pan-y flex-col items-center gap-5 overflow-hidden rounded-3xl py-6 outline-none select-none focus-visible:ring-2 focus-visible:ring-blue-500 active:cursor-grabbing"
    >
      <div className="relative w-full" style={{ height: size, perspective: size * 5 }}>
        {covers.map((cover, i) => {
          const offset = i - index;
          const side = Math.sign(offset);
          return (
            <motion.button
              key={cover.title}
              type="button"
              tabIndex={-1}
              aria-label={cover.title}
              aria-current={offset === 0}
              onClick={() => go(i)}
              initial={false}
              animate={{
                x: side * size * 0.52 + offset * spacing,
                z: offset === 0 ? 0 : -size * 0.7,
                rotateY: -side * angle,
              }}
              transition={reduceMotion ? { duration: 0 } : { type: "spring", visualDuration, bounce }}
              style={{
                width: size,
                height: size,
                marginLeft: -size / 2,
                zIndex: covers.length - Math.abs(offset),
                background: cover.image ? `url(${cover.image}) center / cover` : cover.background,
              }}
              className="absolute top-0 left-1/2 cursor-[inherit] overflow-hidden rounded-xl shadow-[0_18px_36px_-16px_rgba(0,0,0,0.55)] outline-none"
            >
              <motion.span
                aria-hidden
                initial={false}
                animate={{ opacity: Math.min(0.55, Math.abs(offset) * 0.18) }}
                className="absolute inset-0 bg-black"
              />
              <span aria-hidden className="absolute inset-0 rounded-xl ring-1 ring-white/20 ring-inset" />
            </motion.button>
          );
        })}
      </div>
      <motion.div
        key={index}
        role="status"
        initial={{ opacity: 0, y: reduceMotion ? 0 : 6, filter: "blur(4px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.25 }}
        className="text-center"
      >
        <p className="text-[15px] font-semibold text-neutral-900 dark:text-white">{covers[index].title}</p>
        <p className="text-[13px] text-neutral-500 dark:text-neutral-400">{covers[index].subtitle}</p>
      </motion.div>
    </motion.div>
  );
}
