"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const DEFAULT_STEPS = ["Reading your files", "Comparing options", "Writing the answer", "Checking the details"];

/* Eight dots of a 3 x 3 ring, lit in order around the edge. */
const RING = [0, 1, 2, 5, 8, 7, 6, 3];

export default function ThinkingText({
  steps = DEFAULT_STEPS,
  interval = 2600,
  shimmer = 1.8,
  done = false,
  doneLabel = "Done",
}: {
  steps?: string[];
  /** Milliseconds each step stays up. */
  interval?: number;
  /** Seconds one shimmer sweep takes. */
  shimmer?: number;
  /** Stops the loop and shows `doneLabel`. */
  done?: boolean;
  doneLabel?: string;
}) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (done || steps.length < 2) return;
    const id = setInterval(() => setIndex((i) => i + 1), interval);
    return () => clearInterval(id);
  }, [done, interval, steps.length]);

  const text = done ? doneLabel : steps[index % steps.length];

  return (
    <div role="status" className="flex items-center gap-3 text-[17px] font-medium">
      <span aria-hidden className="grid grid-cols-3 gap-[3px]">
        {Array.from({ length: 9 }, (_, i) => {
          const order = RING.indexOf(i);
          return (
            <motion.span
              key={`${i}-${done}`}
              className={`h-1 w-1 rounded-full ${done ? "bg-emerald-500" : "bg-neutral-900 dark:bg-white"}`}
              initial={{ opacity: done ? 1 : 0.2 }}
              animate={done || reduceMotion || order < 0 ? { opacity: done ? 1 : 0.35 } : { opacity: [0.2, 1, 0.2] }}
              transition={{ duration: 1.1, repeat: done || reduceMotion ? 0 : Infinity, delay: Math.max(order, 0) * 0.1 }}
            />
          );
        })}
      </span>
      <span className="relative inline-grid">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={text}
            initial={{ opacity: 0, y: reduceMotion ? 0 : 10, filter: "blur(5px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: reduceMotion ? 0 : -10, filter: "blur(5px)" }}
            transition={{ type: "spring", visualDuration: 0.4, bounce: 0 }}
            className="whitespace-nowrap"
          >
            {done || reduceMotion ? (
              <span className="text-neutral-800 dark:text-neutral-100">{text}</span>
            ) : (
              <motion.span
                animate={{ backgroundPosition: ["150% 0", "-50% 0"] }}
                transition={{ duration: shimmer, repeat: Infinity, ease: "linear" }}
                className="bg-[linear-gradient(100deg,#a3a3a3_40%,#171717_50%,#a3a3a3_60%)] bg-[length:200%_100%] bg-clip-text text-transparent dark:bg-[linear-gradient(100deg,#737373_40%,#fff_50%,#737373_60%)]"
              >
                {text}
              </motion.span>
            )}
          </motion.span>
        </AnimatePresence>
      </span>
    </div>
  );
}
