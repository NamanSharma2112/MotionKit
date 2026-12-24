"use client";

import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from "motion/react";

const SNAP = { type: "spring", visualDuration: 0.35, bounce: 0.1 } as const;

/* One drum of the picker. Use several side by side for times or dates. */
export function Wheel({
  options,
  defaultIndex = 0,
  label,
  itemHeight = 38,
  visible = 5,
  width = 72,
  onChange,
}: {
  options: string[];
  defaultIndex?: number;
  /** Accessible name, e.g. "Hour". */
  label: string;
  itemHeight?: number;
  /** Rows shown at once; use an odd number. */
  visible?: number;
  width?: number;
  onChange?: (index: number) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const last = options.length - 1;
  // Scroll position, measured in rows.
  const position = useMotionValue(defaultIndex);
  const [index, setIndex] = useState(defaultIndex);
  const controls = useRef<AnimationPlaybackControls | null>(null);

  const step = 180 / (visible + 1);
  const radius = itemHeight / 2 / Math.tan((step * Math.PI) / 360);
  const clamp = (n: number) => Math.max(0, Math.min(last, n));

  useMotionValueEvent(position, "change", (p) => {
    const next = clamp(Math.round(p));
    if (next !== index) {
      setIndex(next);
      onChange?.(next);
    }
  });

  const settle = (to: number) => {
    controls.current?.stop();
    controls.current = animate(position, clamp(Math.round(to)), reduceMotion ? { duration: 0 } : SNAP);
  };

  // React attaches wheel listeners as passive, and this one must hold the page still.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout>;
    const onWheel = (e: WheelEvent) => {
      const at = position.get();
      const next = Math.max(0, Math.min(last, at + e.deltaY / 90));
      if (next === at) return; // at an end: let the page scroll
      e.preventDefault();
      controls.current?.stop();
      position.set(next);
      clearTimeout(timer);
      timer = setTimeout(() => {
        controls.current = animate(position, Math.round(position.get()), SNAP);
      }, 90);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      clearTimeout(timer);
      controls.current?.stop();
    };
  }, [last, position]);

  return (
    <motion.div
      ref={root}
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={last}
      aria-valuenow={index}
      aria-valuetext={options[index]}
      onPanStart={() => controls.current?.stop()}
      onPan={(_, info) => {
        const at = position.get();
        const out = at < 0 || at > last;
        position.set(at - (info.delta.y / itemHeight) * (out ? 0.35 : 1));
      }}
      onPanEnd={(_, info) => settle(position.get() - (info.velocity.y / itemHeight) * 0.18)}
      onKeyDown={(e) => {
        const moves: Record<string, number> = {
          ArrowUp: index - 1,
          ArrowDown: index + 1,
          PageUp: index - 5,
          PageDown: index + 5,
          Home: 0,
          End: last,
        };
        if (!(e.key in moves)) return;
        e.preventDefault();
        settle(moves[e.key]);
      }}
      style={{ width, height: radius * 2, perspective: 700 }}
      className="relative cursor-grab touch-none rounded-xl outline-none select-none focus-visible:ring-2 focus-visible:ring-blue-500 active:cursor-grabbing"
    >
      <div className="absolute inset-0" style={{ transformStyle: "preserve-3d", transform: `translateZ(${-radius}px)` }}>
        {options.map((option, i) =>
          Math.abs(i - index) <= visible / 2 + 1 ? (
            <Row
              key={option}
              option={option}
              i={i}
              position={position}
              step={step}
              radius={radius}
              height={itemHeight}
              onPick={() => settle(i)}
            />
          ) : null,
        )}
      </div>
    </motion.div>
  );
}

function Row({
  option,
  i,
  position,
  step,
  radius,
  height,
  onPick,
}: {
  option: string;
  i: number;
  position: MotionValue<number>;
  step: number;
  radius: number;
  height: number;
  onPick: () => void;
}) {
  const transform = useTransform(position, (p) => `rotateX(${(p - i) * step}deg) translateZ(${radius}px)`);
  const opacity = useTransform(position, (p) => {
    const away = Math.abs(p - i) * step;
    return away > 88 ? 0 : Math.pow(Math.cos((away * Math.PI) / 180), 1.6);
  });
  return (
    <motion.span
      aria-hidden
      onTap={onPick}
      style={{ transform, opacity, height, top: `calc(50% - ${height / 2}px)` }}
      className="absolute inset-x-0 grid place-items-center text-[22px] font-medium text-neutral-900 tabular-nums [backface-visibility:hidden] dark:text-white"
    >
      {option}
    </motion.span>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");
const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1));
const MINUTES = Array.from({ length: 12 }, (_, i) => pad(i * 5));
const PERIODS = ["AM", "PM"];

export default function WheelPicker({
  itemHeight = 38,
  visible = 5,
  defaultTime = "9:30 AM",
  onChange,
}: {
  itemHeight?: number;
  /** Rows shown at once; use an odd number. */
  visible?: number;
  /** Starting time, written like "9:30 AM". Minutes snap to fives. */
  defaultTime?: string;
  onChange?: (time: string) => void;
}) {
  const [initial] = useState(() => {
    const [, h = "9", m = "30", p = "AM"] = /^(\d+):(\d+)\s*(AM|PM)$/i.exec(defaultTime) ?? [];
    return [
      Math.max(0, HOURS.indexOf(String(Number(h)))),
      Math.min(11, Math.round(Number(m) / 5)),
      p.toUpperCase() === "PM" ? 1 : 0,
    ];
  });
  const picked = useRef(initial);

  const pick = (column: number, index: number) => {
    picked.current = picked.current.map((v, c) => (c === column ? index : v));
    const [h, m, p] = picked.current;
    onChange?.(`${HOURS[h]}:${MINUTES[m]} ${PERIODS[p]}`);
  };
  const shared = { itemHeight, visible };

  return (
    <div
      role="group"
      aria-label="Time"
      className="relative flex w-fit overflow-hidden rounded-3xl border border-neutral-200 bg-white px-4 py-2 shadow-sm dark:border-neutral-700 dark:bg-neutral-800"
    >
      <span
        aria-hidden
        style={{ height: itemHeight, top: `calc(50% - ${itemHeight / 2}px)` }}
        className="absolute inset-x-3 rounded-xl bg-neutral-100 dark:bg-neutral-700/70"
      />
      <Wheel {...shared} label="Hour" options={HOURS} defaultIndex={initial[0]} width={56} onChange={(i) => pick(0, i)} />
      <Wheel {...shared} label="Minute" options={MINUTES} defaultIndex={initial[1]} width={56} onChange={(i) => pick(1, i)} />
      <Wheel {...shared} label="AM or PM" options={PERIODS} defaultIndex={initial[2]} width={60} onChange={(i) => pick(2, i)} />
    </div>
  );
}
