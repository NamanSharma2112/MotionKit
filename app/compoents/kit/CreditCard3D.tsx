"use client";

import { useRef, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";

export default function CreditCard3D({
  name = "Ana Ruiz",
  last4 = "4242",
  expiry = "09/29",
  cvc = "123",
  brand = "Northbank",
  background = "linear-gradient(125deg,#111827 0%,#1e3a8a 45%,#7c3aed 78%,#f472b6 115%)",
  tilt = 14,
  flipped,
  onFlippedChange,
}: {
  name?: string;
  /** Only ever pass the last four digits. */
  last4?: string;
  expiry?: string;
  cvc?: string;
  brand?: string;
  /** Any CSS background. */
  background?: string;
  /** Maximum lean toward the pointer, in degrees. */
  tilt?: number;
  /** Controlled side. Leave out to flip on click. */
  flipped?: boolean;
  onFlippedChange?: (flipped: boolean) => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const reduceMotion = useReducedMotion();
  const [inner, setInner] = useState(false);
  const back = flipped ?? inner;
  const max = reduceMotion ? 0 : tilt;

  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const spring = { stiffness: 180, damping: 20, mass: 0.6 };
  const sx = useSpring(px, spring);
  const sy = useSpring(py, spring);
  const rotateX = useTransform(sy, [0, 1], [max, -max]);
  const rotateY = useTransform(sx, [0, 1], [-max, max]);
  const glareX = useTransform(sx, [0, 1], [0, 100]);
  const glareY = useTransform(sy, [0, 1], [0, 100]);
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,.38), transparent 55%)`;
  const foilShift = useTransform(sx, [0, 1], [0, 220]);
  const foil = useMotionTemplate`linear-gradient(115deg, transparent 20%, rgba(255,120,200,.35) 35%, rgba(120,220,255,.35) 48%, rgba(250,240,120,.3) 60%, transparent 75%) ${foilShift}% 0 / 220% 100%`;

  const face =
    "absolute inset-0 block overflow-hidden rounded-[18px] text-white [backface-visibility:hidden] ring-1 ring-white/15 ring-inset";
  const sheen = (
    <>
      <motion.span aria-hidden style={{ background: foil }} className="absolute inset-0 mix-blend-screen" />
      <motion.span aria-hidden style={{ background: glare }} className="absolute inset-0" />
    </>
  );

  return (
    <button
      ref={ref}
      type="button"
      onClick={() => {
        setInner(!back);
        onFlippedChange?.(!back);
      }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        px.set((e.clientX - r.left) / r.width);
        py.set((e.clientY - r.top) / r.height);
      }}
      onPointerLeave={() => {
        px.set(0.5);
        py.set(0.5);
      }}
      style={{ perspective: 1000 }}
      className="block h-[196px] w-[312px] max-w-full cursor-pointer rounded-[18px] outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-4 dark:focus-visible:ring-offset-neutral-900"
    >
      <span className="sr-only">{`${brand} card ending in ${last4}, showing the ${back ? "back" : "front"}. Activate to flip.`}</span>
      <motion.span aria-hidden style={{ rotateX, rotateY, transformStyle: "preserve-3d" }} className="relative block h-full w-full">
        <motion.span
          initial={false}
          animate={{ rotateY: back ? 180 : 0 }}
          transition={reduceMotion ? { duration: 0 } : { type: "spring", visualDuration: 0.6, bounce: 0.2 }}
          style={{ transformStyle: "preserve-3d" }}
          className="absolute inset-0 block rounded-[18px] shadow-[0_24px_48px_-20px_rgba(30,27,75,0.6)]"
        >
          <span className={face} style={{ background }}>
            {sheen}
            <span className="absolute top-5 left-6 text-[17px] font-semibold tracking-tight">{brand}</span>
            <svg aria-hidden viewBox="0 0 40 30" className="absolute top-[68px] left-6 w-10">
              <rect width="40" height="30" rx="6" fill="#e9c46a" />
              <path d="M0 10h13v10H0M40 10H27v10h13M13 0v30M27 0v30" fill="none" stroke="#8a6a1f" strokeWidth="1.2" />
            </svg>
            <span className="absolute bottom-[54px] left-6 font-mono text-[17px] tracking-[0.12em]">
              •••• •••• •••• {last4}
            </span>
            <span className="absolute bottom-5 left-6 text-[13px] font-medium">{name}</span>
            <span className="absolute right-6 bottom-5 text-[13px] font-medium tabular-nums">{expiry}</span>
          </span>
          <span className={face} style={{ background, transform: "rotateY(180deg)" }}>
            {sheen}
            <span className="absolute inset-x-0 top-6 h-10 bg-black/80" />
            <span className="absolute top-[88px] right-6 left-6 flex h-9 items-center justify-end rounded-md bg-white/90 px-3 font-mono text-sm text-neutral-900 italic">
              {cvc}
            </span>
            <span className="absolute bottom-5 left-6 text-[11px] text-white/70">Authorised signature</span>
            <span className="absolute right-6 bottom-5 text-[13px] font-semibold">{brand}</span>
          </span>
        </motion.span>
      </motion.span>
    </button>
  );
}
