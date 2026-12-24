"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const SPRING = { type: "spring", visualDuration: 0.5, bounce: 0.18 } as const;

function Digit({ digit }: { digit: number }) {
  const reduceMotion = useReducedMotion();
  return (
    <span className="relative inline-block h-[1em] overflow-hidden leading-none [mask-image:linear-gradient(transparent,#000_12%,#000_88%,transparent)]">
      {/* Holds the width of one digit; the column itself is out of flow. */}
      <span className="invisible">0</span>
      <motion.span
        initial={false}
        animate={{ y: `${-digit * 10}%` }}
        transition={reduceMotion ? { duration: 0 } : SPRING}
        className="absolute inset-x-0 top-0 flex flex-col items-center"
      >
        {Array.from({ length: 10 }, (_, n) => (
          <span key={n} className="h-[1em]">
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

/* Any number, any Intl format. Each digit rolls on its own column. */
export function RollingNumber({
  value,
  locale = "en-US",
  format,
  className = "",
}: {
  value: number;
  locale?: string;
  format?: Intl.NumberFormatOptions;
  className?: string;
}) {
  const text = new Intl.NumberFormat(locale, format).format(value);
  const chars = [...text];
  return (
    <span className={`inline-flex items-center leading-none tabular-nums ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-flex items-center">
        <AnimatePresence mode="popLayout" initial={false}>
          {chars.map((c, i) => (
            <motion.span
              // Keyed from the right, so the ones column stays the ones column.
              key={`${chars.length - i}-${/\d/.test(c) ? "digit" : c}`}
              layout="position"
              initial={{ opacity: 0, filter: "blur(4px)" }}
              animate={{ opacity: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, filter: "blur(4px)" }}
              transition={SPRING}
              className="inline-block"
            >
              {/\d/.test(c) ? <Digit digit={Number(c)} /> : c}
            </motion.span>
          ))}
        </AnimatePresence>
      </span>
    </span>
  );
}

export default function RollingPrice({
  monthly = 24,
  yearly = 190,
  currency = "USD",
  plan = "Pro",
  onChange,
}: {
  /** Price per month when billed monthly. */
  monthly?: number;
  /** Price per year when billed yearly. */
  yearly?: number;
  /** ISO currency code. */
  currency?: string;
  plan?: string;
  onChange?: (billing: "monthly" | "yearly") => void;
}) {
  const id = useId();
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const saving = Math.max(0, Math.round((1 - yearly / (monthly * 12)) * 100));

  return (
    <div className="w-64 rounded-2xl border border-neutral-200 bg-white p-5 text-left shadow-sm dark:border-neutral-700 dark:bg-neutral-800">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-neutral-900 dark:text-white">{plan}</p>
        <motion.span
          initial={false}
          animate={{ opacity: billing === "yearly" ? 1 : 0, scale: billing === "yearly" ? 1 : 0.9 }}
          transition={{ type: "spring", visualDuration: 0.25, bounce: 0.3 }}
          className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
        >
          Save {saving}%
        </motion.span>
      </div>
      <p className="mt-3 flex items-baseline gap-1.5 text-neutral-900 dark:text-white">
        <RollingNumber
          value={billing === "monthly" ? monthly : yearly}
          format={{ style: "currency", currency, maximumFractionDigits: 0 }}
          className="text-5xl font-semibold tracking-tight"
        />
        <span className="text-sm text-neutral-500 dark:text-neutral-400">
          /{billing === "monthly" ? "month" : "year"}
        </span>
      </p>
      <div
        role="radiogroup"
        aria-label="Billing period"
        className="mt-5 grid grid-cols-2 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-900"
      >
        {(["monthly", "yearly"] as const).map((b) => (
          <label
            key={b}
            className={`relative grid h-8 cursor-pointer place-items-center rounded-lg text-[13px] font-medium capitalize transition-colors has-focus-visible:ring-2 has-focus-visible:ring-blue-500 ${
              billing === b ? "text-neutral-900 dark:text-white" : "text-neutral-500 dark:text-neutral-400"
            }`}
          >
            <input
              type="radio"
              name={id}
              checked={billing === b}
              onChange={() => {
                setBilling(b);
                onChange?.(b);
              }}
              className="sr-only"
            />
            {billing === b && (
              <motion.span
                layoutId={`${id}-pill`}
                transition={{ type: "spring", visualDuration: 0.3, bounce: 0.15 }}
                className="absolute inset-0 rounded-lg bg-white shadow-sm dark:bg-neutral-700"
              />
            )}
            <span className="relative">{b}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
