"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";

export type Keycap = {
  /** What is printed on the key. */
  label: string;
  /** `event.key` value that presses it, e.g. "Meta" or "k". */
  keyName: string;
  /** Width in key units. */
  units?: number;
  color?: string;
  textColor?: string;
};

const DEFAULT_KEYS: Keycap[] = [
  { label: "⌘", keyName: "Meta", units: 1.25 },
  { label: "⇧", keyName: "Shift", units: 1.25 },
  { label: "K", keyName: "k", color: "#ff5a36", textColor: "#ffffff" },
];

export default function Keycaps({
  keys = DEFAULT_KEYS,
  size = 72,
  depth = 26,
  travel = 14,
  tilt = 52,
  turn = -24,
  onKeyPress,
}: {
  keys?: Keycap[];
  /** Side of a one-unit key, in pixels. */
  size?: number;
  /** Key height in pixels. */
  depth?: number;
  /** How far a key sinks when pressed. */
  travel?: number;
  /** Camera tilt in degrees; 0 looks straight down. */
  tilt?: number;
  /** Rotation of the board in degrees. */
  turn?: number;
  onKeyPress?: (key: Keycap) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root);
  const [down, setDown] = useState<ReadonlySet<string>>(new Set());

  const press = (name: string, on: boolean) =>
    setDown((prev) => {
      if (prev.has(name) === on) return prev;
      const next = new Set(prev);
      if (on) next.add(name);
      else next.delete(name);
      return next;
    });

  // Mirrors the real keyboard, but only while visible, and never blocks a key.
  useEffect(() => {
    if (!inView) return;
    const match = (e: KeyboardEvent) =>
      keys.find((k) => k.keyName.toLowerCase() === e.key.toLowerCase());
    const onDown = (e: KeyboardEvent) => {
      const key = match(e);
      if (key) press(key.keyName, true);
    };
    const onUp = (e: KeyboardEvent) => {
      const key = match(e);
      if (key) press(key.keyName, false);
      // macOS swallows other keyups while ⌘ is held, so release everything.
      if (e.key === "Meta") setDown(new Set());
    };
    const clear = () => setDown(new Set());
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", clear);
    };
  }, [inView, keys]);

  return (
    <div ref={root} style={{ perspective: 1400 }} className="grid place-items-center p-6">
      <div
        role="group"
        aria-label="Keyboard shortcut"
        style={{ gap: size * 0.12, transformStyle: "preserve-3d", transform: `rotateX(${tilt}deg) rotateZ(${turn}deg)` }}
        className="flex"
      >
        {keys.map((k) => (
          <Key
            key={k.keyName}
            cap={k}
            size={size}
            depth={depth}
            travel={travel}
            pressed={down.has(k.keyName)}
            onPress={(on) => {
              press(k.keyName, on);
              if (on) onKeyPress?.(k);
            }}
          />
        ))}
      </div>
    </div>
  );
}

function Key({
  cap,
  size,
  depth,
  travel,
  pressed,
  onPress,
}: {
  cap: Keycap;
  size: number;
  depth: number;
  travel: number;
  pressed: boolean;
  onPress: (on: boolean) => void;
}) {
  const reduceMotion = useReducedMotion();
  const color = cap.color ?? "#f1f1ef";
  const width = size * (cap.units ?? 1);
  const inset = size * 0.09;
  const slabs = Math.max(4, Math.round(depth / 1.5));

  return (
    <button
      type="button"
      aria-label={cap.keyName}
      onPointerDown={() => onPress(true)}
      onPointerUp={() => onPress(false)}
      onPointerLeave={() => pressed && onPress(false)}
      onPointerCancel={() => onPress(false)}
      style={{ width, height: size, transformStyle: "preserve-3d" }}
      className="group relative block cursor-pointer touch-none outline-none select-none"
    >
      {/* Shadow on the desk; tighter when the key is down. */}
      <motion.span
        aria-hidden
        initial={false}
        animate={{ opacity: pressed ? 0.3 : 0.2, scale: pressed ? 1.02 : 1.1 }}
        className="absolute inset-0 rounded-2xl bg-black blur-md"
      />
      <motion.span
        initial={false}
        animate={{ z: pressed ? -travel : 0 }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : pressed
              ? { duration: 0.05, ease: "easeOut" }
              : { type: "spring", stiffness: 700, damping: 18 }
        }
        style={{ transformStyle: "preserve-3d" }}
        className="absolute inset-0 block"
      >
        {/* The body: rounded slabs stacked through its height, tapering slightly. */}
        {Array.from({ length: slabs }, (_, i) => (
          <span
            key={i}
            aria-hidden
            className="absolute rounded-[14px]"
            style={{
              inset: (i / slabs - 1) * size * 0.035,
              transform: `translateZ(${(i / slabs) * depth}px)`,
              background: `linear-gradient(100deg, color-mix(in srgb, ${color}, #000 32%), color-mix(in srgb, ${color}, #000 16%) 55%, color-mix(in srgb, ${color}, #000 40%))`,
            }}
          />
        ))}
        <span
          className="absolute inset-0 rounded-[14px] ring-blue-500 group-focus-visible:ring-4"
          style={{ transform: `translateZ(${depth}px)`, background: `color-mix(in srgb, ${color}, #000 7%)` }}
        >
          {/* The dished top of the cap. */}
          <span
            className="absolute flex items-start justify-start rounded-[11px] font-semibold"
            style={{
              inset,
              padding: size * 0.1,
              fontSize: size * 0.28,
              lineHeight: 1,
              color: cap.textColor ?? "#26262a",
              background: `linear-gradient(160deg, color-mix(in srgb, ${color}, #fff 22%), ${color} 70%)`,
              boxShadow: "inset 0 1px 0 rgba(255,255,255,.5), inset 0 -2px 5px rgba(0,0,0,.08)",
            }}
          >
            {cap.label}
          </span>
        </span>
      </motion.span>
    </button>
  );
}
