"use client";

import { useRef, type ReactNode } from "react";
import {
  animate,
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from "motion/react";

export type RingItem = { title: string; image?: string; background?: string; content?: ReactNode };

const DEFAULT_ITEMS: RingItem[] = [
  { title: "Dune", background: "radial-gradient(circle at 70% 25%,#fff3c4 0 11%,transparent 12%),linear-gradient(165deg,#fdba74 0 48%,#ea580c 49% 66%,#7c2d12 67%)" },
  { title: "Tide", background: "radial-gradient(circle at 28% 28%,#ecfeff 0 9%,transparent 10%),linear-gradient(190deg,#67e8f9 0 44%,#0891b2 45% 64%,#164e63 65%)" },
  { title: "Moss", background: "radial-gradient(circle at 62% 30%,#fef9c3 0 10%,transparent 11%),linear-gradient(172deg,#bef264 0 42%,#4d7c0f 43% 68%,#1a2e05 69%)" },
  { title: "Dusk", background: "radial-gradient(circle at 40% 34%,#fecdd3 0 12%,transparent 13%),linear-gradient(185deg,#c084fc 0 50%,#7e22ce 51% 70%,#2e1065 71%)" },
  { title: "Ember", background: "radial-gradient(circle at 74% 32%,#fef08a 0 10%,transparent 11%),linear-gradient(168deg,#fb7185 0 46%,#be123c 47% 67%,#4c0519 68%)" },
  { title: "Frost", background: "radial-gradient(circle at 30% 24%,#ffffff 0 10%,transparent 11%),linear-gradient(194deg,#bfdbfe 0 45%,#3b82f6 46% 66%,#1e3a8a 67%)" },
  { title: "Clay", background: "radial-gradient(circle at 56% 28%,#ffedd5 0 11%,transparent 12%),linear-gradient(176deg,#d6d3d1 0 47%,#a8a29e 48% 65%,#44403c 66%)" },
  { title: "Reef", background: "radial-gradient(circle at 66% 26%,#fdf4ff 0 10%,transparent 11%),linear-gradient(188deg,#f9a8d4 0 43%,#14b8a6 44% 66%,#134e4a 67%)" },
];

export default function RingGallery({
  items = DEFAULT_ITEMS,
  cardWidth = 120,
  cardHeight = 160,
  gap = 16,
  speed = 10,
  tilt = -8,
}: {
  items?: RingItem[];
  cardWidth?: number;
  cardHeight?: number;
  /** Space between neighbouring cards, in pixels. */
  gap?: number;
  /** Idle rotation in degrees per second. 0 turns it off. */
  speed?: number;
  /** Camera tilt in degrees. */
  tilt?: number;
}) {
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root);
  const reduceMotion = useReducedMotion();
  const rotation = useMotionValue(0);
  const busy = useRef(false);
  const controls = useRef<AnimationPlaybackControls | null>(null);

  const step = 360 / items.length;
  // The radius at which cards of this width sit side by side on the ring.
  const radius = Math.max(cardWidth * 0.9, (cardWidth + gap) / 2 / Math.tan(Math.PI / items.length));

  useAnimationFrame((_, delta) => {
    if (!inView || busy.current || reduceMotion || !speed) return;
    rotation.set(rotation.get() - (speed * Math.min(delta, 50)) / 1000);
  });

  const settle = (to: number) => {
    controls.current?.stop();
    busy.current = true;
    controls.current = animate(rotation, to, {
      type: "spring",
      visualDuration: 0.55,
      bounce: 0.12,
      onComplete: () => {
        busy.current = false;
      },
    });
  };

  return (
    <motion.div
      ref={root}
      role="group"
      aria-roledescription="carousel"
      aria-label={`Ring gallery: ${items.map((i) => i.title).join(", ")}`}
      tabIndex={0}
      onPanStart={() => {
        controls.current?.stop();
        busy.current = true;
      }}
      onPan={(_, info) => rotation.set(rotation.get() + (info.delta.x / radius) * 50)}
      onPanEnd={(_, info) => {
        // Throw it: project the release velocity, then land square on a card.
        const thrown = rotation.get() + (info.velocity.x / radius) * 14;
        settle(Math.round(thrown / step) * step);
      }}
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        const by = e.key === "ArrowRight" ? -1 : 1;
        settle((Math.round(rotation.get() / step) + by) * step);
      }}
      style={{ width: radius * 2 + cardWidth * 0.6, height: cardHeight * 1.5, perspective: radius * 5 }}
      className="grid max-w-full cursor-grab touch-pan-y place-items-center rounded-3xl outline-none select-none focus-visible:ring-2 focus-visible:ring-blue-500 active:cursor-grabbing"
    >
      <div style={{ transformStyle: "preserve-3d", transform: `translateZ(${-radius}px) rotateX(${tilt}deg)` }}>
        <motion.div
          style={{ width: cardWidth, height: cardHeight, rotateY: rotation, transformStyle: "preserve-3d" }}
          className="relative"
        >
          {items.map((item, i) => (
            <RingCard key={item.title} item={item} angle={i * step} radius={radius} rotation={rotation} />
          ))}
        </motion.div>
      </div>
    </motion.div>
  );
}

function RingCard({
  item,
  angle,
  radius,
  rotation,
}: {
  item: RingItem;
  angle: number;
  radius: number;
  rotation: MotionValue<number>;
}) {
  // 1 facing the viewer, 0 at the back: drives a cheap depth fade.
  const facing = useTransform(rotation, (r) => (1 + Math.cos(((r + angle) * Math.PI) / 180)) / 2);
  const shade = useTransform(facing, [0, 0.5, 1], [0.72, 0.4, 0]);

  return (
    <div
      style={{
        transform: `rotateY(${angle}deg) translateZ(${radius}px)`,
        background: item.image ? `url(${item.image}) center / cover` : item.background,
      }}
      className="absolute inset-0 overflow-hidden rounded-2xl bg-neutral-300"
    >
      {item.content ?? (
        <span className="absolute bottom-3 left-3.5 text-sm font-semibold text-white">{item.title}</span>
      )}
      <motion.span aria-hidden style={{ opacity: shade }} className="absolute inset-0 bg-neutral-950" />
    </div>
  );
}
