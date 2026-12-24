"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Mic, Phone, PhoneOff, Timer } from "lucide-react";

export type IslandView = {
  id: string;
  width: number;
  height: number;
  /** Corner radius; defaults to fully round. */
  radius?: number;
  content: ReactNode;
};

function Bars({ color = "#34d399" }: { color?: string }) {
  const reduceMotion = useReducedMotion();
  return (
    <span className="flex h-4 items-center gap-[3px]" aria-hidden>
      {[0.5, 1, 0.65, 0.85].map((h, i) => (
        <motion.span
          key={i}
          className="h-full w-[3px] rounded-full"
          style={{ background: color, scaleY: h }}
          animate={reduceMotion ? undefined : { scaleY: [h, 0.25, 1, h] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.12, ease: "easeInOut" }}
        />
      ))}
    </span>
  );
}

const DEFAULT_VIEWS: IslandView[] = [
  {
    id: "idle",
    width: 126,
    height: 36,
    content: <span className="sr-only">Idle. Activate to see the next state.</span>,
  },
  {
    id: "recording",
    width: 210,
    height: 36,
    content: (
      <div className="flex w-full items-center justify-between px-3 text-[13px] font-medium">
        <span className="flex items-center gap-2 text-red-400">
          <Mic size={14} /> Recording
        </span>
        <Bars color="#f87171" />
      </div>
    ),
  },
  {
    id: "call",
    width: 330,
    height: 76,
    radius: 38,
    content: (
      <div className="flex w-full items-center gap-3 px-4">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-amber-300 to-rose-500 text-sm font-bold text-white">
          AR
        </span>
        <span className="flex-1 text-left">
          <span className="block text-xs text-neutral-400">Incoming call</span>
          <span className="block text-[15px] font-semibold">Ana Ruiz</span>
        </span>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-red-500">
          <PhoneOff size={16} />
        </span>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-500">
          <Phone size={16} />
        </span>
      </div>
    ),
  },
  {
    id: "music",
    width: 330,
    height: 112,
    radius: 34,
    content: (
      <div className="flex w-full flex-col gap-3 px-5">
        <div className="flex items-center gap-3">
          <span className="h-11 w-11 rounded-xl bg-[conic-gradient(from_40deg,#818cf8,#f472b6,#fbbf24,#818cf8)]" />
          <span className="flex-1 text-left">
            <span className="block text-[15px] font-semibold">Slow Morning</span>
            <span className="block text-xs text-neutral-400">The Paper Kites Club</span>
          </span>
          <Bars />
        </div>
        <span className="h-1 overflow-hidden rounded-full bg-white/20">
          <span className="block h-full w-2/5 rounded-full bg-white" />
        </span>
      </div>
    ),
  },
  {
    id: "timer",
    width: 176,
    height: 36,
    content: (
      <div className="flex w-full items-center justify-between px-3 text-[13px] font-medium text-amber-400">
        <Timer size={15} />
        <span className="tabular-nums">4:32</span>
      </div>
    ),
  },
];

export default function DynamicIsland({
  views = DEFAULT_VIEWS,
  view,
  onViewChange,
  visualDuration = 0.45,
  bounce = 0.28,
}: {
  views?: IslandView[];
  /** Id of the view to show. Leave out to let clicks cycle through them. */
  view?: string;
  onViewChange?: (id: string) => void;
  /** Seconds the morph appears to take. */
  visualDuration?: number;
  /** Springiness, 0 to 1. */
  bounce?: number;
}) {
  const [inner, setInner] = useState(views[0].id);
  const reduceMotion = useReducedMotion();
  const index = Math.max(0, views.findIndex((v) => v.id === (view ?? inner)));
  const current = views[index];

  const next = () => {
    const id = views[(index + 1) % views.length].id;
    setInner(id);
    onViewChange?.(id);
  };

  return (
    <motion.button
      type="button"
      onClick={next}
      initial={false}
      animate={{
        width: current.width,
        height: current.height,
        borderRadius: current.radius ?? current.height / 2,
      }}
      transition={reduceMotion ? { duration: 0 } : { type: "spring", visualDuration, bounce }}
      whileTap={{ scale: 0.97 }}
      className="relative flex max-w-full items-center overflow-hidden bg-black text-white shadow-[0_12px_32px_-12px_rgba(0,0,0,0.5)] ring-1 ring-white/10 outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      <AnimatePresence initial={false}>
        <motion.span
          key={current.id}
          initial={{ opacity: 0, scale: 0.92, filter: "blur(6px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)", transition: { duration: 0.28, delay: 0.08 } }}
          exit={{ opacity: 0, scale: 0.96, filter: "blur(6px)", transition: { duration: 0.12 } }}
          style={{ width: current.width, x: "-50%" }}
          className="absolute inset-y-0 left-1/2 flex items-center"
        >
          {current.content}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}
