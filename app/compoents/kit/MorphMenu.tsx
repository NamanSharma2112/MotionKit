"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { FileText, FolderPlus, ImagePlus, Plus, Upload } from "lucide-react";

export type MorphMenuItem = { label: string; icon?: ReactNode; shortcut?: string; onSelect?: () => void };

const DEFAULT_ITEMS: MorphMenuItem[] = [
  { label: "New document", icon: <FileText size={16} />, shortcut: "N" },
  { label: "New folder", icon: <FolderPlus size={16} />, shortcut: "F" },
  { label: "Add image", icon: <ImagePlus size={16} />, shortcut: "I" },
  { label: "Upload file", icon: <Upload size={16} />, shortcut: "U" },
];

const ROW = 40;
const PAD = 6;

export default function MorphMenu({
  label = "Create",
  items = DEFAULT_ITEMS,
  width = 224,
  buttonWidth = 112,
  visualDuration = 0.35,
  bounce = 0.18,
}: {
  label?: string;
  items?: MorphMenuItem[];
  /** Width of the open menu. */
  width?: number;
  /** Width of the closed button. */
  buttonWidth?: number;
  /** Seconds the morph appears to take. */
  visualDuration?: number;
  /** Springiness, 0 to 1. */
  bounce?: number;
}) {
  const id = useId();
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const rows = useRef<(HTMLButtonElement | null)[]>([]);

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) requestAnimationFrame(() => trigger.current?.focus());
  };

  useEffect(() => {
    if (!open) return;
    rows.current[0]?.focus({ preventScroll: true });
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    const at = rows.current.findIndex((r) => r === document.activeElement);
    const focus = (i: number) => rows.current[(i + items.length) % items.length]?.focus();
    if (e.key === "Escape") close();
    else if (e.key === "Tab") close(false);
    else if (e.key === "ArrowDown") focus(at + 1);
    else if (e.key === "ArrowUp") focus(at - 1);
    else if (e.key === "Home") focus(0);
    else if (e.key === "End") focus(items.length - 1);
    else return;
    if (e.key !== "Tab") e.preventDefault();
  };

  const swap = {
    initial: { opacity: 0, filter: "blur(6px)" },
    animate: { opacity: 1, filter: "blur(0px)" },
    exit: { opacity: 0, filter: "blur(6px)", transition: { duration: 0.1 } },
    transition: { duration: 0.2, delay: 0.05 },
  };

  return (
    // The wrapper keeps the button's footprint, so opening never shifts the page.
    <div ref={root} onKeyDown={onKeyDown} style={{ width: buttonWidth, height: 40 }} className="relative">
      <motion.div
        initial={false}
        animate={{
          width: open ? width : buttonWidth,
          height: open ? items.length * ROW + PAD * 2 : 40,
          borderRadius: open ? 18 : 20,
        }}
        transition={reduceMotion ? { duration: 0 } : { type: "spring", visualDuration, bounce }}
        style={{ x: "-50%" }}
        className={`absolute top-0 left-1/2 overflow-hidden transition-colors duration-200 ${
          open
            ? "z-20 bg-white shadow-[0_18px_44px_-16px_rgba(0,0,0,0.35)] ring-1 ring-black/10 dark:bg-neutral-800 dark:ring-white/10"
            : "bg-neutral-900 dark:bg-white"
        }`}
      >
        <AnimatePresence initial={false}>
          {open ? (
            <motion.div
              key="menu"
              {...swap}
              role="menu"
              id={id}
              aria-label={label}
              style={{ width, padding: PAD }}
              className="absolute top-0 left-0"
            >
              {items.map((item, i) => (
                <button
                  key={item.label}
                  ref={(el) => {
                    rows.current[i] = el;
                  }}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  onPointerEnter={(e) => e.currentTarget.focus({ preventScroll: true })}
                  onClick={() => {
                    item.onSelect?.();
                    close();
                  }}
                  style={{ height: ROW }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-neutral-600 outline-none focus:bg-neutral-100 focus:text-neutral-950 dark:text-neutral-300 dark:focus:bg-neutral-700 dark:focus:text-white"
                >
                  {item.icon}
                  <span className="flex-1 whitespace-nowrap">{item.label}</span>
                  {item.shortcut && <kbd className="font-sans text-xs text-neutral-400">{item.shortcut}</kbd>}
                </button>
              ))}
            </motion.div>
          ) : (
            <motion.button
              key="button"
              {...swap}
              ref={trigger}
              type="button"
              aria-haspopup="menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
              style={{ width: buttonWidth }}
              className="absolute top-0 left-0 flex h-10 items-center justify-center gap-1.5 rounded-full text-sm font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-inset dark:text-neutral-900"
            >
              <Plus size={16} strokeWidth={2.4} />
              {label}
            </motion.button>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
