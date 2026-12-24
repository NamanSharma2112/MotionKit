"use client";

import { useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

export type StackLayer = { label: string; content: ReactNode };

const line = "block rounded-full";
const DEFAULT_LAYERS: StackLayer[] = [
  {
    label: "Data",
    content: (
      <span className="grid h-full grid-cols-6 gap-1.5 bg-neutral-800 p-5">
        {Array.from({ length: 24 }, (_, i) => (
          <span key={i} className="rounded-[3px] bg-white" style={{ opacity: 0.12 + ((i * 7) % 10) / 14 }} />
        ))}
      </span>
    ),
  },
  {
    label: "Logic",
    content: (
      <span className="flex h-full flex-col justify-center gap-2.5 bg-blue-600 p-4">
        {[70, 45, 82, 30].map((w, i) => (
          <span key={i} className={`${line} h-2 bg-white/80`} style={{ width: `${w}%`, marginLeft: i % 2 ? 14 : 0 }} />
        ))}
      </span>
    ),
  },
  {
    label: "Interface",
    content: (
      <span className="flex h-full flex-col gap-2.5 bg-white p-4">
        <span className={`${line} h-2.5 w-2/5 bg-neutral-900`} />
        <span className={`${line} h-1.5 w-4/5 bg-neutral-300`} />
        <span className={`${line} h-1.5 w-3/5 bg-neutral-300`} />
        <span className="mt-auto flex gap-2">
          <span className={`${line} h-6 w-16 bg-blue-600`} />
          <span className={`${line} h-6 w-12 bg-neutral-200`} />
        </span>
      </span>
    ),
  },
];

export default function LayerStack({
  layers = DEFAULT_LAYERS,
  size = 168,
  gap = 58,
  rest = 14,
  open,
}: {
  /** Bottom layer first. */
  layers?: StackLayer[];
  /** Layer edge length in pixels. */
  size?: number;
  /** Distance between layers when opened, in pixels. */
  gap?: number;
  /** Distance between layers at rest, in pixels. */
  rest?: number;
  /** Controlled state. Leave out to open on hover, focus or tap. */
  open?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const [inner, setInner] = useState(false);
  const spread = open ?? inner;
  const distance = spread ? gap : rest;
  const middle = (layers.length - 1) / 2;

  return (
    <button
      type="button"
      aria-expanded={spread}
      aria-label={`Layers: ${layers.map((l) => l.label).join(", ")}`}
      onPointerEnter={(e) => e.pointerType === "mouse" && setInner(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setInner(false)}
      onPointerUp={(e) => e.pointerType !== "mouse" && setInner((v) => !v)}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && setInner(true)}
      onBlur={() => setInner(false)}
      style={{ width: size * 1.9, height: size * 1.55 }}
      className="relative grid cursor-pointer place-items-center rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      <span
        style={{ width: size, height: size, transformStyle: "preserve-3d", transform: "rotateX(56deg) rotateZ(-45deg)" }}
        className="relative block"
      >
        {layers.map((layer, i) => (
          <motion.span
            key={layer.label}
            initial={false}
            animate={{ z: (i - middle) * distance }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { type: "spring", visualDuration: 0.5, bounce: 0.25, delay: Math.abs(i - middle) * 0.03 }
            }
            style={{ transformStyle: "preserve-3d" }}
            className="absolute inset-0 block"
          >
            <span className="absolute inset-0 block overflow-hidden rounded-2xl shadow-[-14px_14px_28px_-10px_rgba(0,0,0,0.35)] ring-1 ring-black/10">
              {layer.content}
            </span>
          </motion.span>
        ))}
      </span>
      {layers.map((layer, i) => (
        <motion.span
          key={layer.label}
          aria-hidden
          initial={false}
          animate={{
            opacity: spread ? 1 : 0,
            x: spread ? 0 : -8,
            // sin(56°): how far a lift along Z travels on screen.
            y: -(i - middle) * distance * 0.83,
          }}
          transition={reduceMotion ? { duration: 0 } : { type: "spring", visualDuration: 0.4, bounce: 0.1 }}
          className="absolute left-[86%] flex items-center gap-2 text-[13px] font-medium whitespace-nowrap text-neutral-600 dark:text-neutral-300"
        >
          <span className="h-px w-4 bg-current opacity-50" />
          {layer.label}
        </motion.span>
      ))}
    </button>
  );
}
