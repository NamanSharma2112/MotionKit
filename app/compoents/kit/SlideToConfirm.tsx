"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { Check, ChevronRight } from "lucide-react";

const KNOB = 48;
const PAD = 4;
const SNAP = { type: "spring", visualDuration: 0.35, bounce: 0.2 } as const;

export default function SlideToConfirm({
  label = "Slide to pay",
  doneLabel = "Payment sent",
  width = 280,
  threshold = 0.85,
  resetAfter = 2000,
  onConfirm,
}: {
  label?: string;
  doneLabel?: string;
  /** Track width in pixels. */
  width?: number;
  /** How much of the track (0 to 1) counts as confirmed on release. */
  threshold?: number;
  /** Milliseconds before sliding back. 0 keeps the done state. */
  resetAfter?: number;
  onConfirm?: () => void;
}) {
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const travel = width - KNOB - PAD * 2;
  const x = useMotionValue(0);
  const labelOpacity = useTransform(x, [0, travel * 0.55], [1, 0]);
  const labelX = useTransform(x, [0, travel], [0, 28]);
  const fill = useTransform(x, (v) => v + KNOB + PAD * 2);
  const fillOpacity = useTransform(x, [0, 14], [0, 1]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const confirm = () => {
    if (done) return;
    animate(x, travel, SNAP);
    setDone(true);
    onConfirm?.();
    if (resetAfter > 0) {
      timer.current = setTimeout(() => {
        setDone(false);
        animate(x, 0, SNAP);
      }, resetAfter);
    }
  };

  return (
    <div
      style={{ width, height: KNOB + PAD * 2 }}
      className="relative overflow-hidden rounded-full bg-neutral-200/80 select-none dark:bg-neutral-800"
    >
      <motion.div
        aria-hidden
        style={{ width: fill, opacity: fillOpacity }}
        className={`absolute inset-y-0 left-0 rounded-full transition-colors duration-300 ${done ? "bg-emerald-500" : "bg-blue-600"}`}
      />
      <motion.span
        aria-hidden
        style={{ opacity: labelOpacity, x: labelX }}
        className="absolute inset-0 flex items-center justify-center pl-10 text-sm font-medium text-neutral-600 dark:text-neutral-300"
      >
        {label}
      </motion.span>
      <motion.span
        role="status"
        initial={false}
        animate={{ opacity: done ? 1 : 0, y: done ? 0 : 8, filter: done ? "blur(0px)" : "blur(4px)" }}
        transition={{ duration: 0.25, delay: done ? 0.1 : 0 }}
        className="absolute inset-0 flex items-center justify-center pr-10 text-sm font-semibold text-white"
      >
        {done ? doneLabel : ""}
      </motion.span>
      <motion.button
        type="button"
        drag={done ? false : "x"}
        dragConstraints={{ left: 0, right: travel }}
        dragElastic={0}
        dragMomentum={false}
        onDragEnd={() => (x.get() >= travel * threshold ? confirm() : animate(x, 0, SNAP))}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            confirm();
          }
        }}
        aria-label={done ? doneLabel : `${label}. Drag right, or press Enter.`}
        whileTap={{ scale: 0.95 }}
        style={{ x, width: KNOB, height: KNOB, top: PAD, left: PAD }}
        className="absolute grid cursor-grab touch-none place-items-center rounded-full bg-white text-neutral-900 shadow-[0_2px_8px_rgba(0,0,0,0.25)] outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 active:cursor-grabbing"
      >
        <motion.span
          key={done ? "check" : "arrow"}
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", visualDuration: 0.25, bounce: 0.4 }}
        >
          {done ? <Check size={20} strokeWidth={2.6} className="text-emerald-600" /> : <ChevronRight size={22} />}
        </motion.span>
      </motion.button>
    </div>
  );
}
