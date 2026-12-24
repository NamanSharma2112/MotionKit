"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Bold, Italic, Link2, List, Underline } from "lucide-react";

export type TooltipGroupItem = { label: string; icon: ReactNode; shortcut?: string; onClick?: () => void };

const DEFAULT_ITEMS: TooltipGroupItem[] = [
  { label: "Bold", icon: <Bold size={17} />, shortcut: "⌘B" },
  { label: "Italic", icon: <Italic size={17} />, shortcut: "⌘I" },
  { label: "Underline", icon: <Underline size={17} />, shortcut: "⌘U" },
  { label: "Insert link", icon: <Link2 size={17} />, shortcut: "⌘K" },
  { label: "List", icon: <List size={17} />, shortcut: "⌘⇧8" },
];

export default function TooltipGroup({
  items = DEFAULT_ITEMS,
  delay = 250,
}: {
  items?: TooltipGroupItem[];
  /** Milliseconds before the first tooltip opens. Moving between items is instant. */
  delay?: number;
}) {
  const reduceMotion = useReducedMotion();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [tip, setTip] = useState<{ index: number; x: number; direction: number } | null>(null);

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
  };
  useEffect(() => clear, []);

  const show = (index: number, el: HTMLElement, wait: number) => {
    clear();
    const x = el.offsetLeft + el.offsetWidth / 2;
    const open = () =>
      setTip((prev) => ({ index, x, direction: prev ? Math.sign(index - prev.index) : 0 }));
    if (tip || wait === 0) open();
    else timer.current = setTimeout(open, wait);
  };
  const hide = () => {
    clear();
    setTip(null);
  };

  const item = tip ? items[tip.index] : null;
  const slide = { type: "spring", visualDuration: 0.25, bounce: 0.12 } as const;

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      onPointerLeave={hide}
      onKeyDown={(e) => e.key === "Escape" && hide()}
      className="relative flex gap-1 rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-sm dark:border-neutral-700 dark:bg-neutral-800"
    >
      {items.map((it, i) => (
        <button
          key={it.label}
          type="button"
          aria-label={it.label}
          onClick={it.onClick}
          onPointerEnter={(e) => e.pointerType === "mouse" && show(i, e.currentTarget, delay)}
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && show(i, e.currentTarget, 0)}
          onBlur={hide}
          className="grid h-10 w-10 place-items-center rounded-xl text-neutral-600 transition-colors outline-none hover:bg-neutral-100 hover:text-neutral-950 focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-neutral-300 dark:hover:bg-neutral-700 dark:hover:text-white"
        >
          {it.icon}
        </button>
      ))}
      <AnimatePresence>
        {tip && item && (
          <motion.div
            key="tip"
            aria-hidden
            initial={{ opacity: 0, y: reduceMotion ? 0 : 6, scale: 0.96, x: tip.x }}
            animate={{ opacity: 1, y: 0, scale: 1, x: tip.x }}
            exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.1 } }}
            transition={slide}
            className="pointer-events-none absolute bottom-full left-0 mb-2.5 w-0"
          >
            <motion.div
              layout
              transition={slide}
              style={{ borderRadius: 9 }}
              className="absolute bottom-0 left-0 flex -translate-x-1/2 overflow-hidden bg-neutral-900 px-2.5 py-1.5 text-[13px] font-medium whitespace-nowrap text-white dark:bg-white dark:text-neutral-900"
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={item.label}
                  layout="position"
                  initial={{ opacity: 0, x: reduceMotion ? 0 : tip.direction * 16, filter: "blur(3px)" }}
                  animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, filter: "blur(3px)", transition: { duration: 0.1 } }}
                  transition={slide}
                  className="flex gap-2"
                >
                  {item.label}
                  {item.shortcut && <span className="opacity-55">{item.shortcut}</span>}
                </motion.span>
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
