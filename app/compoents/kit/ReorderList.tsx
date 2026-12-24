"use client";

import { useState } from "react";
import { motion, Reorder, useDragControls, useReducedMotion } from "motion/react";
import { GripVertical } from "lucide-react";

export type ReorderItem = { id: string; label: string; done?: boolean };

const DEFAULT_ITEMS: ReorderItem[] = [
  { id: "a", label: "Sketch the empty state", done: true },
  { id: "b", label: "Tune the drawer spring" },
  { id: "c", label: "Write release notes" },
  { id: "d", label: "Ship it" },
];

export default function ReorderList({
  defaultItems = DEFAULT_ITEMS,
  onChange,
}: {
  defaultItems?: ReorderItem[];
  /** Fires with the full list after a reorder or a tick. */
  onChange?: (items: ReorderItem[]) => void;
}) {
  const [items, setItems] = useState(defaultItems);
  const [announcement, setAnnouncement] = useState("");

  const update = (next: ReorderItem[]) => {
    setItems(next);
    onChange?.(next);
  };

  const move = (id: string, by: number) => {
    const from = items.findIndex((i) => i.id === id);
    const to = from + by;
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [picked] = next.splice(from, 1);
    next.splice(to, 0, picked);
    update(next);
    setAnnouncement(`${picked.label} moved to position ${to + 1} of ${items.length}`);
  };

  return (
    <>
      <Reorder.Group
        axis="y"
        values={items}
        onReorder={update}
        className="flex w-72 max-w-full flex-col gap-2"
      >
        {items.map((item) => (
          <Row
            key={item.id}
            item={item}
            onMove={(by) => move(item.id, by)}
            onToggle={() =>
              update(items.map((i) => (i.id === item.id ? { ...i, done: !i.done } : i)))
            }
          />
        ))}
      </Reorder.Group>
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </>
  );
}

function Row({
  item,
  onMove,
  onToggle,
}: {
  item: ReorderItem;
  onMove: (by: number) => void;
  onToggle: () => void;
}) {
  const controls = useDragControls();
  const reduceMotion = useReducedMotion();
  const draw = reduceMotion ? { duration: 0 } : { duration: 0.25, ease: "easeOut" as const };

  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={controls}
      whileDrag={{ scale: 1.03, boxShadow: "0 14px 32px -12px rgba(0,0,0,0.35)" }}
      transition={{ type: "spring", visualDuration: 0.28, bounce: 0.15 }}
      className="relative flex h-12 items-center gap-3 rounded-xl border border-neutral-200 bg-white pr-1.5 pl-3 select-none dark:border-neutral-700 dark:bg-neutral-800"
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={!!item.done}
        aria-label={item.label}
        onClick={onToggle}
        className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-800 ${
          item.done ? "border-blue-600 bg-blue-600" : "border-neutral-300 dark:border-neutral-500"
        }`}
      >
        <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="white" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <motion.path
            d="M2.5 6.3 5 8.8 9.6 3.6"
            initial={false}
            animate={{ pathLength: item.done ? 1 : 0, opacity: item.done ? 1 : 0 }}
            transition={draw}
          />
        </svg>
      </button>
      <span className="relative min-w-0 flex-1 text-left text-sm font-medium">
        <span
          className={`relative inline-block max-w-full truncate transition-colors duration-200 ${
            item.done ? "text-neutral-400 dark:text-neutral-500" : "text-neutral-800 dark:text-neutral-100"
          }`}
        >
          {item.label}
          <motion.span
            aria-hidden
            initial={false}
            animate={{ scaleX: item.done ? 1 : 0 }}
            transition={draw}
            className="absolute top-1/2 left-0 h-px w-full origin-left bg-current"
          />
        </span>
      </span>
      <button
        type="button"
        aria-label={`Reorder ${item.label}. Use the up and down arrow keys.`}
        onPointerDown={(e) => controls.start(e)}
        onKeyDown={(e) => {
          if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
          e.preventDefault();
          onMove(e.key === "ArrowUp" ? -1 : 1);
        }}
        className="grid h-9 w-8 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-neutral-400 outline-none hover:text-neutral-600 focus-visible:ring-2 focus-visible:ring-blue-500 active:cursor-grabbing dark:hover:text-neutral-200"
      >
        <GripVertical size={16} />
      </button>
    </Reorder.Item>
  );
}
