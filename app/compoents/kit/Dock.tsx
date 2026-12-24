"use client";

import { useRef, type ReactNode } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { Calendar, Camera, Folder, Mail, Music, Settings } from "lucide-react";

export type DockItem = { label: string; icon: ReactNode; href?: string; onClick?: () => void };

const DEFAULT_ITEMS: DockItem[] = [
  { label: "Files", icon: <Folder /> },
  { label: "Mail", icon: <Mail /> },
  { label: "Calendar", icon: <Calendar /> },
  { label: "Music", icon: <Music /> },
  { label: "Camera", icon: <Camera /> },
  { label: "Settings", icon: <Settings /> },
];

const SPRING = { mass: 0.1, stiffness: 180, damping: 14 };

export default function Dock({
  items = DEFAULT_ITEMS,
  size = 44,
  magnify = 1.6,
  reach = 120,
  className = "",
}: {
  items?: DockItem[];
  /** Resting icon size in pixels. */
  size?: number;
  /** Scale of the icon directly under the pointer. */
  magnify?: number;
  /** How far from the pointer, in pixels, icons still react. */
  reach?: number;
  className?: string;
}) {
  // Infinity means "pointer is away", so every icon rests at its base size.
  const pointerX = useMotionValue(Infinity);

  return (
    <nav
      aria-label="Dock"
      onPointerMove={(e) => e.pointerType === "mouse" && pointerX.set(e.clientX)}
      onPointerLeave={() => pointerX.set(Infinity)}
      style={{ height: size + 16 }}
      className={`flex w-fit items-end gap-2 rounded-[20px] border border-black/10 bg-white/90 p-2 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.25)] dark:border-white/10 dark:bg-neutral-900/90 ${className}`}
    >
      {items.map((item) => (
        <DockIcon
          key={item.label}
          item={item}
          pointerX={pointerX}
          size={size}
          magnify={magnify}
          reach={reach}
        />
      ))}
    </nav>
  );
}

function DockIcon({
  item,
  pointerX,
  size,
  magnify,
  reach,
}: {
  item: DockItem;
  pointerX: MotionValue<number>;
  size: number;
  magnify: number;
  reach: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const peak = reduceMotion ? size : size * magnify;

  const target = useTransform(pointerX, (x) => {
    const el = ref.current;
    if (!el || !Number.isFinite(x)) return size;
    const rect = el.getBoundingClientRect();
    const distance = Math.min(Math.abs(x - (rect.left + rect.width / 2)) / reach, 1);
    // Cosine falloff: flat at the pointer, flat again at the edge of the reach.
    return size + ((peak - size) * (1 + Math.cos(Math.PI * distance))) / 2;
  });
  const width = useSpring(target, SPRING);

  const surface =
    "grid h-full w-full place-items-center rounded-[28%] bg-neutral-100 text-neutral-700 outline-none transition-colors hover:text-neutral-950 focus-visible:ring-2 focus-visible:ring-blue-500 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:text-white [&>svg]:h-[46%] [&>svg]:w-[46%]";

  return (
    <motion.div ref={ref} style={{ width, height: width }} className="group relative shrink-0">
      {item.href ? (
        <a href={item.href} aria-label={item.label} className={surface}>
          {item.icon}
        </a>
      ) : (
        <button type="button" onClick={item.onClick} aria-label={item.label} className={surface}>
          {item.icon}
        </button>
      )}
      <span
        aria-hidden
        className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 translate-y-1 rounded-md bg-neutral-900 px-2 py-1 text-xs font-medium whitespace-nowrap text-white opacity-0 transition duration-150 group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 dark:bg-white dark:text-neutral-900"
      >
        {item.label}
      </span>
    </motion.div>
  );
}
