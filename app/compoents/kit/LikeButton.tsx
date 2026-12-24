"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Heart } from "lucide-react";

const COLORS = ["#f43f5e", "#fb923c", "#facc15", "#38bdf8", "#a78bfa"];

export default function LikeButton({
  count = 128,
  defaultLiked = false,
  particles = 12,
  spread = 34,
  onLikedChange,
}: {
  /** Likes from everyone else; the user's own like is added on top. */
  count?: number;
  defaultLiked?: boolean;
  /** Number of dots in the burst. */
  particles?: number;
  /** How far the dots travel, in pixels. */
  spread?: number;
  onLikedChange?: (liked: boolean) => void;
}) {
  const reduceMotion = useReducedMotion();
  const [liked, setLiked] = useState(defaultLiked);
  const [burst, setBurst] = useState(0);
  const total = count + (liked ? 1 : 0);

  const toggle = () => {
    const next = !liked;
    setLiked(next);
    if (next) setBurst((b) => b + 1);
    onLikedChange?.(next);
  };

  return (
    <motion.button
      type="button"
      onClick={toggle}
      aria-pressed={liked}
      aria-label={`Like, ${total} likes`}
      whileTap={{ scale: 0.95 }}
      className="flex h-12 items-center gap-2.5 rounded-full border border-neutral-200 bg-white px-5 text-[15px] font-semibold text-neutral-800 shadow-sm outline-none select-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:focus-visible:ring-offset-neutral-900"
    >
      <span className="relative grid h-5 w-5 place-items-center">
        <motion.span
          key={liked ? `on-${burst}` : "off"}
          initial={reduceMotion || burst === 0 ? false : { scale: liked ? 0.4 : 0.85 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 520, damping: 14 }}
        >
          <Heart
            size={20}
            className={liked ? "text-rose-500" : "text-neutral-400"}
            fill={liked ? "currentColor" : "none"}
          />
        </motion.span>
        {liked && burst > 0 && !reduceMotion && (
          <span key={burst} aria-hidden className="pointer-events-none absolute top-1/2 left-1/2">
            <motion.span
              initial={{ scale: 0.3, opacity: 0.8 }}
              animate={{ scale: 1, opacity: 0 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="absolute -top-6 -left-6 h-12 w-12 rounded-full border-2 border-rose-400"
            />
            {Array.from({ length: particles }, (_, i) => {
              const angle = (i / particles) * Math.PI * 2;
              // Alternate near and far dots so the ring reads as a burst.
              const reach = spread * (i % 2 ? 1 : 0.68);
              return (
                <motion.span
                  key={i}
                  initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                  animate={{ x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, scale: 0, opacity: 1 }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  style={{ background: COLORS[i % COLORS.length] }}
                  className="absolute -top-[3px] -left-[3px] h-1.5 w-1.5 rounded-full"
                />
              );
            })}
          </span>
        )}
      </span>
      <span aria-hidden className="relative inline-flex overflow-hidden tabular-nums">
        <AnimatePresence mode="popLayout" initial={false} custom={liked ? 1 : -1}>
          <motion.span
            key={total}
            custom={liked ? 1 : -1}
            variants={{
              enter: (d: number) => ({ y: reduceMotion ? 0 : d * 16, opacity: 0 }),
              rest: { y: 0, opacity: 1 },
              leave: (d: number) => ({ y: reduceMotion ? 0 : d * -16, opacity: 0 }),
            }}
            initial="enter"
            animate="rest"
            exit="leave"
            transition={{ type: "spring", visualDuration: 0.25, bounce: 0.1 }}
          >
            {total}
          </motion.span>
        </AnimatePresence>
      </span>
    </motion.button>
  );
}
