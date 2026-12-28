"use client";

import { useRef, useState, type ReactNode } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";

type Side = "heads" | "tails";

export default function CoinFlip({
  size = 132,
  thickness = 12,
  height = 120,
  spins = 4,
  duration = 1.1,
  heads = "1",
  tails = "★",
  onResult,
}: {
  /** Coin diameter in pixels. */
  size?: number;
  /** Coin depth in pixels. */
  thickness?: number;
  /** How high the toss goes, in pixels. */
  height?: number;
  /** Full turns in the air. */
  spins?: number;
  /** Seconds in the air. */
  duration?: number;
  heads?: ReactNode;
  tails?: ReactNode;
  onResult?: (side: Side) => void;
}) {
  const reduceMotion = useReducedMotion();
  const [side, setSide] = useState<Side>("heads");
  const [flips, setFlips] = useState(0);
  const flying = useRef(false);
  const rotateX = useMotionValue(0);
  const y = useMotionValue(0);
  const shadowScale = useTransform(y, [-height, 0], [0.55, 1]);
  const shadowOpacity = useTransform(y, [-height, 0], [0.12, 0.35]);

  const flip = async () => {
    if (flying.current) return;
    flying.current = true;
    const next: Side = Math.random() < 0.5 ? "heads" : "tails";
    const from = rotateX.get();
    const turned = side === next ? 0 : 180;
    const to = from + spins * 360 + turned;

    if (reduceMotion) {
      rotateX.set(to);
    } else {
      // Gravity: decelerate up, accelerate down, then one small bounce.
      void animate(y, [0, -height, 0, -height * 0.07, 0], {
        duration: duration * 1.25,
        times: [0, 0.4, 0.8, 0.9, 1],
        ease: ["easeOut", "easeIn", "easeOut", "easeIn"],
      });
      await animate(rotateX, to, { duration, ease: [0.2, 0.55, 0.45, 1] });
    }
    // Keep the angle small so repeated flips never lose precision.
    rotateX.set(to % 360);
    setSide(next);
    setFlips((f) => f + 1);
    flying.current = false;
    onResult?.(next);
  };

  const layers = Math.max(2, Math.round(thickness / 1.5));
  const face =
    "absolute inset-0 grid place-items-center rounded-full font-bold text-amber-900/80 [backface-visibility:hidden]";
  const metal: React.CSSProperties = {
    background:
      "radial-gradient(circle at 32% 26%, #fff6cf 0%, #fcd668 28%, #eeb02f 62%, #c98412 100%)",
    boxShadow: `inset 0 0 0 ${size * 0.035}px #f9d26a, inset 0 0 0 ${size * 0.05}px #b87a14, inset 0 0 ${size * 0.12}px rgba(120,70,0,.35)`,
    fontSize: size * 0.46,
    textShadow: "0 1px 0 rgba(255,255,255,.55), 0 -1px 0 rgba(120,70,0,.4)",
  };

  return (
    <div className="flex flex-col items-center" style={{ paddingTop: height * 0.5 }}>
      <button
        type="button"
        onClick={flip}
        style={{ width: size, height: size, perspective: size * 6 }}
        className="relative cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-4 dark:focus-visible:ring-offset-neutral-900"
      >
        <span className="sr-only">Flip the coin</span>
        <motion.span
          aria-hidden
          style={{ y, rotateX, rotateY: -14, transformStyle: "preserve-3d" }}
          className="absolute inset-0 block"
        >
          {/* The edge: thin discs stacked through the coin's depth. */}
          {Array.from({ length: layers }, (_, i) => (
            <span
              key={i}
              aria-hidden
              className="absolute inset-0 rounded-full"
              style={{
                background: i % 2 ? "#b87a14" : "#dfa02a",
                transform: `translateZ(${(i / (layers - 1) - 0.5) * (thickness - 1)}px)`,
              }}
            />
          ))}
          <span className={face} style={{ ...metal, transform: `translateZ(${thickness / 2}px)` }}>
            {heads}
          </span>
          <span className={face} style={{ ...metal, transform: `rotateX(180deg) translateZ(${thickness / 2}px)` }}>
            {tails}
          </span>
        </motion.span>
      </button>
      <motion.span
        aria-hidden
        style={{ scale: shadowScale, opacity: shadowOpacity, width: size * 0.8, height: size * 0.12 }}
        className="mt-5 rounded-[50%] bg-[radial-gradient(closest-side,#000,transparent)]"
      />
      <p role="status" className="mt-2 h-5 text-sm font-medium text-neutral-600 dark:text-neutral-400">
        {!flips ? "Tap to flip" : side === "heads" ? "Heads" : "Tails"}
      </p>
    </div>
  );
}
