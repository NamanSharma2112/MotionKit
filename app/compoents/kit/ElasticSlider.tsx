"use client";

import { useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { Volume1, Volume2 } from "lucide-react";

const RELEASE = { type: "spring", stiffness: 420, damping: 16, mass: 0.8 } as const;
const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

export default function ElasticSlider({
  value,
  defaultValue = 60,
  min = 0,
  max = 100,
  step = 1,
  stretch = 28,
  label = "Volume",
  onValueChange,
}: {
  /** Controlled value. Leave out to let the slider manage itself. */
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  /** Furthest the track can be pulled past its ends, in pixels. */
  stretch?: number;
  label?: string;
  onValueChange?: (value: number) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [inner, setInner] = useState(defaultValue);
  const [active, setActive] = useState(false);
  const current = clamp(value ?? inner, min, max);
  const fraction = (current - min) / (max - min);

  // Signed pull past an end: negative on the left, positive on the right.
  const pull = useMotionValue(0);
  const trackWidth = useMotionValue(200);
  const scaleX = useTransform(() => 1 + Math.abs(pull.get()) / trackWidth.get());
  const scaleY = useTransform(() => 1 - (Math.abs(pull.get()) / Math.max(stretch, 1)) * 0.3);
  const transformOrigin = useTransform(pull, (p) => (p < 0 ? "100% 50%" : "0% 50%"));
  const leftX = useTransform(pull, (p) => Math.min(p, 0));
  const rightX = useTransform(pull, (p) => Math.max(p, 0));

  const commit = (next: number) => {
    const decimals = (String(step).split(".")[1] ?? "").length;
    const stepped = clamp(min + Math.round((next - min) / step) * step, min, max);
    const rounded = Number(stepped.toFixed(decimals));
    setInner(rounded);
    if (rounded !== current) onValueChange?.(rounded);
  };

  const update = (clientX: number) => {
    const el = track.current;
    if (!el) return;
    // offsetWidth ignores the stretch, so the maths never chases itself.
    const width = el.offsetWidth;
    const parent = el.parentElement!.getBoundingClientRect();
    const ratio = parent.width / el.parentElement!.offsetWidth || 1;
    const px = (clientX - parent.left) / ratio;
    trackWidth.set(width);
    commit(min + (px / width) * (max - min));
    const over = px < 0 ? px : px > width ? px - width : 0;
    // Rubber band: resistance grows the further you pull.
    const eased = (Math.sign(over) * stretch * Math.abs(over)) / (Math.abs(over) + stretch * 2);
    pull.set(reduceMotion ? 0 : eased);
  };

  const release = () => {
    setActive(false);
    animate(pull, 0, RELEASE);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const big = (max - min) / 10;
    const moves: Record<string, number> = {
      ArrowRight: current + step,
      ArrowUp: current + step,
      ArrowLeft: current - step,
      ArrowDown: current - step,
      PageUp: current + big,
      PageDown: current - big,
      Home: min,
      End: max,
    };
    if (!(e.key in moves)) return;
    e.preventDefault();
    commit(moves[e.key]);
  };

  return (
    <div className="flex w-72 max-w-full items-center gap-3 text-neutral-500 select-none dark:text-neutral-400">
      <motion.span style={{ x: leftX }} aria-hidden>
        <Volume1 size={18} />
      </motion.span>
      <div className="relative flex-1">
        <motion.div
          ref={track}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={current}
          onKeyDown={onKeyDown}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setActive(true);
            update(e.clientX);
          }}
          onPointerMove={(e) => active && update(e.clientX)}
          onPointerUp={release}
          onPointerCancel={release}
          style={{ scaleX, scaleY, transformOrigin }}
          className="group flex h-8 cursor-grab touch-none items-center outline-none active:cursor-grabbing"
        >
          <motion.div
            animate={{ height: active ? 14 : 8 }}
            transition={{ type: "spring", visualDuration: 0.2, bounce: 0.2 }}
            className="relative w-full overflow-hidden rounded-full bg-neutral-200 group-focus-visible:ring-2 group-focus-visible:ring-blue-500 group-focus-visible:ring-offset-4 dark:bg-neutral-700 dark:group-focus-visible:ring-offset-neutral-900"
          >
            <div
              className="absolute inset-0 origin-left bg-neutral-900 dark:bg-white"
              style={{ transform: `scaleX(${fraction})` }}
            />
          </motion.div>
        </motion.div>
      </div>
      <motion.span style={{ x: rightX }} aria-hidden>
        <Volume2 size={18} />
      </motion.span>
      <span aria-hidden className="w-8 text-right text-sm font-medium tabular-nums">
        {current}
      </span>
    </div>
  );
}
