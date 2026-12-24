"use client";

import { useId, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimate, useReducedMotion } from "motion/react";

type Status = "idle" | "checking" | "success" | "error";

export default function OtpInput({
  length = 6,
  label = "One-time code",
  onComplete,
}: {
  /** Number of digits. */
  length?: number;
  /** Accessible name for the field. */
  label?: string;
  /** Called with the full code. Return false (or a promise of it) to reject. */
  onComplete?: (code: string) => boolean | void | Promise<boolean | void>;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [row, animateRow] = useAnimate<HTMLDivElement>();
  const reduceMotion = useReducedMotion();
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const active = Math.min(value.length, length - 1);

  const submit = async (code: string) => {
    setStatus("checking");
    let ok = true;
    try {
      ok = (await onComplete?.(code)) !== false;
    } catch {
      ok = false;
    }
    if (ok) {
      setStatus("success");
      return;
    }
    setStatus("error");
    if (!reduceMotion && row.current) {
      await animateRow(row.current, { x: [0, -8, 7, -5, 3, 0] }, { duration: 0.4 });
    }
    setValue("");
    input.current?.focus();
  };

  const change = (raw: string) => {
    if (status === "checking") return;
    const next = raw.replace(/\D/g, "").slice(0, length);
    setValue(next);
    setStatus("idle");
    if (next.length === length && next !== value) void submit(next);
  };

  return (
    <div ref={row} className="relative flex gap-2">
      {/* One real input sits on top, so paste, autofill and SMS codes just work. */}
      <input
        ref={input}
        value={value}
        onChange={(e) => change(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSelect={(e) => {
          const end = e.currentTarget.value.length;
          e.currentTarget.setSelectionRange(end, end);
        }}
        aria-label={label}
        aria-invalid={status === "error"}
        inputMode="numeric"
        autoComplete="one-time-code"
        className="absolute inset-0 z-10 h-full w-full cursor-text bg-transparent text-transparent caret-transparent opacity-0 outline-none"
      />
      {Array.from({ length }, (_, i) => (
        <div
          key={i}
          aria-hidden
          className={`relative grid h-14 w-11 place-items-center overflow-hidden rounded-xl border text-xl font-semibold tabular-nums transition-colors ${
            status === "success"
              ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
              : status === "error"
                ? "border-red-500 bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400"
                : "border-neutral-200 bg-white text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
          }`}
          style={{ transitionDelay: status === "success" ? `${i * 40}ms` : "0ms" }}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {value[i] && (
              <motion.span
                key={value[i]}
                initial={{ y: 18, opacity: 0, filter: "blur(4px)" }}
                animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                exit={{ y: -12, opacity: 0, filter: "blur(4px)" }}
                transition={{ type: "spring", visualDuration: 0.22, bounce: 0.25 }}
              >
                {value[i]}
              </motion.span>
            )}
          </AnimatePresence>
          {focused && i === active && status === "idle" && (
            <motion.span
              layoutId={`${id}-ring`}
              transition={{ type: "spring", visualDuration: 0.2, bounce: 0.15 }}
              className="absolute inset-0 z-[1] rounded-[11px] ring-2 ring-blue-500 ring-inset"
            />
          )}
          {focused && i === value.length && status === "idle" && (
            <span className="absolute h-6 w-0.5 animate-pulse rounded-full bg-blue-500" />
          )}
        </div>
      ))}
      <span role="status" className="sr-only">
        {status === "success" ? "Code accepted" : status === "error" ? "Code rejected, try again" : ""}
      </span>
    </div>
  );
}
