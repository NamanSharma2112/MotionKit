"use client";

import { useEffect, useRef, useState } from "react";
import {
  animate,
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useTransform,
  type AnimationPlaybackControls,
} from "motion/react";
import { Check, Trash2 } from "lucide-react";

export default function HoldButton({
  label = "Hold to delete",
  doneLabel = "Deleted",
  holdTime = 1.2,
  resetAfter = 1600,
  onConfirm,
  className = "",
}: {
  label?: string;
  doneLabel?: string;
  /** Seconds the button must be held. */
  holdTime?: number;
  /** Milliseconds before returning to idle. 0 keeps the done state. */
  resetAfter?: number;
  onConfirm?: () => void;
  className?: string;
}) {
  const [done, setDone] = useState(false);
  const progress = useMotionValue(0);
  const controls = useRef<AnimationPlaybackControls | null>(null);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hidden = useTransform(progress, (p) => (1 - p) * 100);
  const clipPath = useMotionTemplate`inset(0 ${hidden}% 0 0)`;
  // The button tightens as you commit, then releases.
  const scale = useTransform(progress, [0, 1], [1, 0.96]);

  useEffect(
    () => () => {
      controls.current?.stop();
      if (resetTimer.current) clearTimeout(resetTimer.current);
    },
    [],
  );

  const start = () => {
    if (done) return;
    controls.current?.stop();
    controls.current = animate(progress, 1, {
      // Picking up a half-finished hold only costs the remaining time.
      duration: holdTime * (1 - progress.get()),
      ease: "linear",
      onComplete: () => {
        setDone(true);
        onConfirm?.();
        animate(progress, 0, { duration: 0.25, delay: 0.1 });
        if (resetAfter > 0) resetTimer.current = setTimeout(() => setDone(false), resetAfter);
      },
    });
  };

  const cancel = () => {
    if (done || progress.get() === 0) return;
    controls.current?.stop();
    controls.current = animate(progress, 0, { type: "spring", visualDuration: 0.25, bounce: 0 });
  };

  const content = (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={done ? "done" : "idle"}
        initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
        transition={{ type: "spring", visualDuration: 0.25, bounce: 0 }}
        className="flex items-center gap-2 whitespace-nowrap"
      >
        {done ? <Check size={16} strokeWidth={2.5} /> : <Trash2 size={16} />}
        {done ? doneLabel : label}
      </motion.span>
    </AnimatePresence>
  );

  return (
    <motion.button
      type="button"
      style={{ scale }}
      onPointerDown={(e) => e.button === 0 && start()}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onBlur={cancel}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => (e.key === " " || e.key === "Enter") && cancel()}
      aria-label={done ? doneLabel : `${label}. Press and hold to confirm.`}
      className={`relative h-12 min-w-44 touch-none overflow-hidden rounded-full bg-red-50 px-6 text-sm font-semibold text-red-600 outline-none select-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 dark:bg-red-500/15 dark:text-red-400 dark:focus-visible:ring-offset-neutral-900 ${className}`}
    >
      <span className="flex items-center justify-center">{content}</span>
      {/* Same label in white, revealed left to right by a clip. */}
      <motion.span
        aria-hidden
        style={{ clipPath }}
        className="absolute inset-0 flex items-center justify-center bg-red-600 text-white"
      >
        {content}
      </motion.span>
      <span role="status" className="sr-only">
        {done ? doneLabel : ""}
      </span>
    </motion.button>
  );
}
