"use client";

import { useEffect, useState, type ReactNode } from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";

/* Which cells of a 3 x 3 grid hold a pip, per face. */
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};
/* Where each face sits on the cube. Opposite faces add up to seven. */
const FACES: [number, string][] = [
  [1, "rotateY(0deg)"],
  [6, "rotateY(180deg)"],
  [2, "rotateX(90deg)"],
  [5, "rotateX(-90deg)"],
  [3, "rotateY(90deg)"],
  [4, "rotateY(-90deg)"],
];
/* The cube rotation that brings each face to the front. */
const SHOW: Record<number, [number, number]> = {
  1: [0, 0],
  6: [0, 180],
  2: [-90, 0],
  5: [90, 0],
  3: [0, -90],
  4: [0, 90],
};

type Die = { value: number; x: number; y: number };

export default function DiceRoll({
  count = 2,
  size = 64,
  turns = 2,
  color = "#ef4444",
  visualDuration = 0.9,
  bounce = 0.22,
  onRoll,
}: {
  /** Number of dice. */
  count?: number;
  /** Edge length in pixels. */
  size?: number;
  /** Extra full turns per roll. */
  turns?: number;
  /** Any CSS colour; the shading is layered on top. */
  color?: string;
  /** Seconds the roll appears to take. */
  visualDuration?: number;
  /** Springiness, 0 to 1. */
  bounce?: number;
  onRoll?: (values: number[]) => void;
}) {
  const reduceMotion = useReducedMotion();
  const [rolls, setRolls] = useState(0);
  const [dice, setDice] = useState<Die[]>(() =>
    Array.from({ length: count }, (_, i) => {
      const value = [5, 3, 6, 2, 4, 1][i % 6];
      return { value, x: SHOW[value][0], y: SHOW[value][1] };
    }),
  );

  const roll = () => {
    const next = Array.from({ length: count }, (_, i): Die => {
      const prev = dice[i] ?? { value: 1, x: 0, y: 0 };
      const value = 1 + Math.floor(Math.random() * 6);
      const spin = 360 * (turns + (i % 2));
      // Jump forward to the next whole turn, then add the face's own angle.
      const forward = (angle: number, target: number) =>
        Math.ceil(angle / 360) * 360 + spin + target;
      return { value, x: forward(prev.x, SHOW[value][0]), y: forward(prev.y, SHOW[value][1]) };
    });
    setDice(next);
    setRolls((r) => r + 1);
    onRoll?.(next.map((d) => d.value));
  };

  const shown = Array.from({ length: count }, (_, i) => dice[i] ?? { value: 1, x: 0, y: 0 });
  const total = shown.reduce((sum, d) => sum + d.value, 0);

  return (
    <button
      type="button"
      onClick={roll}
      aria-label={rolls ? `You rolled ${total}. Roll again` : "Tap to roll the dice"}
      className="group flex cursor-pointer flex-col items-center gap-7 rounded-3xl p-5 outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      <span className="flex" style={{ gap: size * 0.55, perspective: 900 }}>
        {shown.map((die, i) => (
          <Toss key={i} rolls={rolls} size={size} duration={visualDuration * 0.95} delay={i * 0.05}>
            {/* A fixed three-quarter view, so depth shows even at rest. */}
            <span
              className="absolute inset-0"
              style={{ transformStyle: "preserve-3d", transform: "rotateX(-22deg) rotateY(26deg)" }}
            >
              <motion.span
                initial={false}
                animate={{ rotateX: die.x, rotateY: die.y }}
                transition={
                  reduceMotion ? { duration: 0 } : { type: "spring", visualDuration, bounce, delay: i * 0.05 }
                }
                // rotateX applies after rotateY here, matching the SHOW table.
                transformTemplate={({ rotateX, rotateY }) => `rotateX(${rotateX}) rotateY(${rotateY})`}
                style={{ transformStyle: "preserve-3d" }}
                className="absolute inset-0"
              >
                {FACES.map(([n, transform]) => (
                  <span
                    key={n}
                    aria-hidden
                    className="absolute inset-0 grid grid-cols-3 grid-rows-3 place-items-center"
                    style={{
                      transform: `${transform} translateZ(${size / 2 - 0.5}px)`,
                      padding: size * 0.15,
                      borderRadius: size * 0.16,
                      backgroundColor: color,
                      backgroundImage:
                        "linear-gradient(140deg, rgba(255,255,255,.35), transparent 45%, rgba(0,0,0,.22))",
                      boxShadow: `inset 0 0 ${size * 0.12}px rgba(0,0,0,.25)`,
                    }}
                  >
                    {Array.from({ length: 9 }, (_, cell) => (
                      <span
                        key={cell}
                        className={`rounded-full ${PIPS[n].includes(cell) ? "bg-white shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)]" : ""}`}
                        style={{ width: size * 0.17, height: size * 0.17 }}
                      />
                    ))}
                  </span>
                ))}
                {/* Fills the rounded corners, so you never see through the cube. */}
                {["", "rotateY(90deg)", "rotateX(90deg)"].map((t) => (
                  <span
                    key={t}
                    aria-hidden
                    className="absolute"
                    style={{ inset: 1, transform: t, borderRadius: size * 0.1, background: color, filter: "brightness(.75)" }}
                  />
                ))}
              </motion.span>
            </span>
          </Toss>
        ))}
      </span>
      <span role="status" className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
        {/* Announced at once, revealed when the dice land. */}
        <motion.span
          key={rolls}
          className="inline-block"
          initial={rolls && !reduceMotion ? { opacity: 0, y: 4 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: visualDuration * 0.9 }}
        >
          {rolls ? `You rolled ${total}` : "Tap to roll"}
        </motion.span>
      </span>
    </button>
  );
}

/* Throws its child up and lets it bounce, once per roll. */
function Toss({
  rolls,
  size,
  duration,
  delay,
  children,
}: {
  rolls: number;
  size: number;
  duration: number;
  delay: number;
  children: ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  const y = useMotionValue(0);

  useEffect(() => {
    if (!rolls || reduceMotion) return;
    const controls = animate(y, [0, -size * 0.9, 0, -size * 0.18, 0], {
      duration,
      delay,
      times: [0, 0.38, 0.74, 0.88, 1],
      ease: ["easeOut", "easeIn", "easeOut", "easeIn"],
    });
    return () => controls.stop();
  }, [rolls, reduceMotion, size, duration, delay, y]);

  return (
    <motion.span style={{ y, width: size, height: size, transformStyle: "preserve-3d" }} className="relative">
      {children}
    </motion.span>
  );
}
