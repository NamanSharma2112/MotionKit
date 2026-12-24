"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";

const DRUM = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.-/&!";
const DEFAULT_MESSAGES = ["LISBON  09:40", "KYOTO   11:15", "OSLO    12:05", "BOARDING NOW!"];

export default function SplitFlap({
  messages = DEFAULT_MESSAGES,
  interval = 3600,
  flipTime = 0.11,
  maxSteps = 9,
  stagger = 0.045,
  size = 30,
}: {
  /** Shown one after another. Pass a single message for a static board. */
  messages?: string[];
  /** Milliseconds between messages. */
  interval?: number;
  /** Seconds one flap takes to fall. */
  flipTime?: number;
  /** Most flaps a cell drops before it lands. */
  maxSteps?: number;
  /** Delay between neighbouring cells, in seconds. */
  stagger?: number;
  /** Letter size in pixels. */
  size?: number;
}) {
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root);
  const [index, setIndex] = useState(0);
  const columns = Math.max(...messages.map((m) => m.length));
  const message = messages[index % messages.length];
  const text = message.toUpperCase().padEnd(columns, " ");

  useEffect(() => {
    if (!inView || messages.length < 2) return;
    const id = setInterval(() => setIndex((i) => i + 1), interval);
    return () => clearInterval(id);
  }, [inView, interval, messages.length]);

  return (
    <div
      ref={root}
      style={{ perspective: size * 24 }}
      className="w-fit rounded-2xl bg-neutral-900 p-3 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.6)] ring-1 ring-white/10"
    >
      <span className="sr-only">{message}</span>
      <div aria-hidden className="flex gap-[3px]">
        {[...text].map((char, i) => (
          <Cell
            key={i}
            target={DRUM.includes(char) ? char : " "}
            delay={i * stagger * 1000}
            flipTime={flipTime}
            maxSteps={maxSteps}
            size={size}
          />
        ))}
      </div>
    </div>
  );
}

function Cell({
  target,
  delay,
  flipTime,
  maxSteps,
  size,
}: {
  target: string;
  delay: number;
  flipTime: number;
  maxSteps: number;
  size: number;
}) {
  const reduceMotion = useReducedMotion();
  // `from` is what the falling flap shows; `char` is what it reveals.
  const [flap, setFlap] = useState({ from: target, char: target, step: 0 });
  const shown = useRef(target);

  useEffect(() => {
    if (shown.current === target) return;
    let timer: ReturnType<typeof setTimeout>;
    const n = DRUM.length;
    const goal = DRUM.indexOf(target);
    const distance = (goal - DRUM.indexOf(shown.current) + n) % n;
    let left = reduceMotion ? 1 : Math.min(distance, maxSteps);

    const tick = () => {
      left -= 1;
      const char = DRUM[(goal - left + n) % n];
      const from = shown.current;
      shown.current = char;
      setFlap((f) => ({ from, char, step: f.step + 1 }));
      if (left > 0) timer = setTimeout(tick, flipTime * 1000);
    };
    timer = setTimeout(tick, reduceMotion ? 0 : delay);
    return () => clearTimeout(timer);
  }, [target, delay, flipTime, maxSteps, reduceMotion]);

  const width = size * 0.92;
  const height = size * 1.5;
  const half = "absolute inset-x-0 h-1/2 overflow-hidden bg-neutral-800 [backface-visibility:hidden]";
  const letter = (c: string, bottom: boolean) => (
    <span
      className="absolute inset-x-0 grid place-items-center font-mono font-semibold text-amber-50"
      style={{ height, fontSize: size, lineHeight: 1, top: bottom ? -height / 2 : 0 }}
    >
      {c}
    </span>
  );

  return (
    <span className="relative block rounded-[5px]" style={{ width, height, transformStyle: "preserve-3d" }}>
      <span className={`${half} top-0 rounded-t-[5px]`}>{letter(flap.char, false)}</span>
      <span className={`${half} bottom-0 rounded-b-[5px]`}>{letter(flap.step ? flap.from : flap.char, true)}</span>
      {flap.step > 0 && (
        <motion.span
          key={flap.step}
          initial={{ rotateX: reduceMotion ? -180 : 0 }}
          animate={{ rotateX: -180 }}
          transition={{ duration: reduceMotion ? 0 : flipTime, ease: "easeIn" }}
          style={{ transformStyle: "preserve-3d", transformOrigin: "50% 100%" }}
          className="absolute inset-x-0 top-0 h-1/2"
        >
          <span className={`${half} top-0 h-full! rounded-t-[5px]`}>{letter(flap.from, false)}</span>
          <span className={`${half} top-0 h-full! rounded-b-[5px]`} style={{ transform: "rotateX(180deg)" }}>
            {letter(flap.char, true)}
          </span>
        </motion.span>
      )}
      <span
        className="absolute inset-x-0 top-1/2 h-px bg-black/70"
        style={{ transform: "translateZ(1px)" }}
      />
    </span>
  );
}
