"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export type AvatarPerson = { name: string; src?: string; color?: string };

const DEFAULT_PEOPLE: AvatarPerson[] = [
  { name: "Ana Ruiz", color: "linear-gradient(135deg,#fdba74,#f43f5e)" },
  { name: "Kofi Mensah", color: "linear-gradient(135deg,#67e8f9,#2563eb)" },
  { name: "Mei Tanaka", color: "linear-gradient(135deg,#bef264,#059669)" },
  { name: "Liam Novak", color: "linear-gradient(135deg,#f0abfc,#7c3aed)" },
  { name: "Zara Haddad", color: "linear-gradient(135deg,#fde047,#ea580c)" },
  { name: "Noah Lind", color: "linear-gradient(135deg,#a5b4fc,#4338ca)" },
  { name: "Ivy Chen", color: "linear-gradient(135deg,#fda4af,#be123c)" },
];

const initials = (name: string) =>
  name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

export default function AvatarGroup({
  people = DEFAULT_PEOPLE,
  max = 5,
  size = 48,
  lift = 12,
}: {
  people?: AvatarPerson[];
  /** Avatars shown before the rest collapse into a +N chip. */
  max?: number;
  size?: number;
  /** How high the hovered avatar rises, in pixels. Neighbours follow at a fraction. */
  lift?: number;
}) {
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState<number | null>(null);
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;

  const rise = (i: number) => {
    if (active === null || reduceMotion) return 0;
    return -lift * [1, 0.45, 0.15][Math.abs(i - active)] || 0;
  };

  const ring =
    "grid place-items-center rounded-full object-cover font-semibold ring-[3px] ring-white dark:ring-neutral-900";
  const box = { width: size, height: size, fontSize: size * 0.32 };

  return (
    <ul className="flex" onPointerLeave={() => setActive(null)}>
      {shown.map((p, i) => (
        <motion.li
          key={p.name}
          tabIndex={0}
          aria-label={p.name}
          onPointerEnter={() => setActive(i)}
          onFocus={() => setActive(i)}
          onBlur={() => setActive(null)}
          animate={{ y: rise(i) }}
          transition={{ type: "spring", stiffness: 420, damping: 15, mass: 0.7 }}
          style={{ marginLeft: i ? -size * 0.24 : 0 }}
          className="relative rounded-full outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          {p.src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.src} alt="" style={box} className={ring} />
          ) : (
            <span aria-hidden style={{ ...box, background: p.color ?? "#525252" }} className={`${ring} text-white`}>
              {initials(p.name)}
            </span>
          )}
          <AnimatePresence>
            {active === i && (
              <motion.span
                aria-hidden
                initial={{ opacity: 0, y: 6, scale: 0.92, x: "-50%" }}
                animate={{ opacity: 1, y: 0, scale: 1, x: "-50%" }}
                exit={{ opacity: 0, y: 4, scale: 0.96, x: "-50%", transition: { duration: 0.1 } }}
                transition={{ type: "spring", visualDuration: 0.22, bounce: 0.3 }}
                className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2.5 rounded-lg bg-neutral-900 px-2.5 py-1 text-[13px] font-medium whitespace-nowrap text-white dark:bg-white dark:text-neutral-900"
              >
                {p.name}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.li>
      ))}
      {rest > 0 && (
        <li style={{ marginLeft: -size * 0.24 }} aria-label={`${rest} more`}>
          <span
            aria-hidden
            style={box}
            className={`${ring} bg-neutral-200 text-neutral-600 dark:bg-neutral-700 dark:text-neutral-200`}
          >
            +{rest}
          </span>
        </li>
      )}
    </ul>
  );
}
