"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Bell, CheckCircle2, X, XCircle } from "lucide-react";

export type ToastTone = "default" | "success" | "error";
export type ToastOptions = { title: string; description?: string; tone?: ToastTone; duration?: number };
type ToastRecord = ToastOptions & { id: number };

/* A tiny store, so toast() can be called from anywhere, not just components. */
const EMPTY: ToastRecord[] = [];
let records: ToastRecord[] = EMPTY;
let nextId = 1;
const listeners = new Set<() => void>();
const publish = (next: ToastRecord[]) => {
  records = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function toast(options: ToastOptions) {
  const id = nextId++;
  publish([{ ...options, id }, ...records].slice(0, 6));
  return id;
}
export const dismissToast = (id: number) => publish(records.filter((t) => t.id !== id));

const ICONS = {
  default: <Bell size={18} className="text-blue-500" />,
  success: <CheckCircle2 size={18} className="text-emerald-500" />,
  error: <XCircle size={18} className="text-red-500" />,
};

const HEIGHT = 66;
const GAP = 8;

/* Render once near the root of your app. */
export function Toaster({
  duration = 4500,
  visible = 3,
  className = "fixed right-4 bottom-4 z-50",
}: {
  duration?: number;
  visible?: number;
  className?: string;
}) {
  const toasts = useSyncExternalStore(subscribe, () => records, () => EMPTY);
  const [expanded, setExpanded] = useState(false);
  const shown = Math.min(toasts.length, visible);

  return (
    <section
      aria-label="Notifications"
      aria-live="polite"
      onPointerEnter={() => setExpanded(true)}
      onPointerLeave={() => setExpanded(false)}
      onFocus={() => setExpanded(true)}
      onBlur={() => setExpanded(false)}
      // The hit area grows with the stack, so moving between toasts keeps it open.
      style={{ height: toasts.length ? (expanded ? shown * (HEIGHT + GAP) : HEIGHT + 20) : 0 }}
      className={`w-80 max-w-[calc(100vw-2rem)] ${className}`}
    >
      <ol className="relative h-full">
        <AnimatePresence>
          {toasts.map((t, i) => (
            <ToastItem
              key={t.id}
              toast={t}
              index={i}
              expanded={expanded}
              visible={visible}
              duration={t.duration ?? duration}
            />
          ))}
        </AnimatePresence>
      </ol>
    </section>
  );
}

function ToastItem({
  toast: t,
  index,
  expanded,
  visible,
  duration,
}: {
  toast: ToastRecord;
  index: number;
  expanded: boolean;
  visible: number;
  duration: number;
}) {
  const reduceMotion = useReducedMotion();
  const remaining = useRef(duration);

  // Reading time doesn't tick down while the stack is open.
  useEffect(() => {
    if (expanded) return;
    const startedAt = performance.now();
    const id = setTimeout(() => dismissToast(t.id), remaining.current);
    return () => {
      clearTimeout(id);
      remaining.current = Math.max(800, remaining.current - (performance.now() - startedAt));
    };
  }, [expanded, t.id]);

  const hidden = index >= visible;

  return (
    <motion.li
      drag="x"
      dragSnapToOrigin
      dragElastic={0.6}
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={(_, info) => {
        if (Math.abs(info.offset.x) > 90 || Math.abs(info.velocity.x) > 500) dismissToast(t.id);
      }}
      initial={{ opacity: 0, y: reduceMotion ? 0 : HEIGHT, scale: 0.96 }}
      animate={{
        opacity: hidden ? 0 : 1,
        y: expanded ? -index * (HEIGHT + GAP) : -index * 10,
        scale: expanded ? 1 : 1 - index * 0.05,
      }}
      exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.16 } }}
      transition={{ type: "spring", visualDuration: 0.35, bounce: 0.12 }}
      style={{ height: HEIGHT, zIndex: 100 - index, pointerEvents: hidden ? "none" : "auto" }}
      inert={hidden}
      className="absolute inset-x-0 bottom-0 flex origin-top touch-pan-y items-center gap-3 rounded-2xl border border-neutral-200 bg-white px-4 shadow-[0_8px_28px_-10px_rgba(0,0,0,0.25)] dark:border-neutral-700 dark:bg-neutral-800"
    >
      <span className="shrink-0">{ICONS[t.tone ?? "default"]}</span>
      <div className="min-w-0 flex-1 text-left">
        <p className="truncate text-sm font-semibold text-neutral-900 dark:text-white">{t.title}</p>
        {t.description && (
          <p className="truncate text-[13px] text-neutral-500 dark:text-neutral-400">{t.description}</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => dismissToast(t.id)}
        aria-label={`Dismiss ${t.title}`}
        className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-neutral-400 outline-none hover:bg-neutral-100 hover:text-neutral-700 focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-neutral-700 dark:hover:text-white"
      >
        <X size={15} />
      </button>
    </motion.li>
  );
}

const SAMPLES: ToastOptions[] = [
  { title: "Deployed to production", description: "Build finished in 38s", tone: "success" },
  { title: "Ana left a comment", description: "“Love the new spring here”" },
  { title: "Upload failed", description: "The file is larger than 20 MB", tone: "error" },
];

/* Ready-made demo: a trigger plus a Toaster kept inside its frame. */
export default function ToastStack({
  buttonLabel = "Show toast",
  duration = 4500,
  visible = 3,
}: {
  buttonLabel?: string;
  /** Milliseconds each toast stays up. */
  duration?: number;
  /** How many toasts peek out of the stack. */
  visible?: number;
}) {
  const count = useRef(0);
  return (
    <div className="relative flex h-72 w-80 max-w-full items-start justify-center">
      <button
        type="button"
        onClick={() => toast(SAMPLES[count.current++ % SAMPLES.length])}
        className="h-10 rounded-full bg-neutral-900 px-5 text-sm font-semibold text-white transition-transform outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 active:scale-[0.97] dark:bg-white dark:text-neutral-900"
      >
        {buttonLabel}
      </button>
      <Toaster duration={duration} visible={visible} className="absolute bottom-0" />
    </div>
  );
}
