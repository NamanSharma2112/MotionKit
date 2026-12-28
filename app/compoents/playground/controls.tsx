"use client";

import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { Pipette, RotateCcw } from "lucide-react";
import { hex as readHex } from "../../lib/playground/validate";
import "./playground.css";

const trim = (v: number, digits: number) => String(Math.round(v * 10 ** digits) / 10 ** digits);

/** The value beside a control. Looks like text, edits like an input. */
function ValueInput({ label, shown, onCommit }: { label: string; shown: string; onCommit: (raw: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null && draft !== shown) onCommit(draft);
    setDraft(null);
  };
  return (
    <input
      type="text"
      className="mk-value mk-value-input"
      aria-label={label}
      spellCheck={false}
      autoComplete="off"
      size={Math.max(4, (draft ?? shown).length)}
      value={draft ?? shown}
      onFocus={(e) => {
        setDraft(shown);
        e.currentTarget.select();
      }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          setDraft(null);
          // Let the state settle so blur does not commit the abandoned draft.
          const el = e.currentTarget;
          requestAnimationFrame(() => el.blur());
        }
      }}
    />
  );
}

/** Slider plus an editable value. `scale` converts the stored value for display
    (opacity 0.5 with scale 100 reads as 50%). */
export function Range({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "px",
  scale = 1,
  digits = 2,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  scale?: number;
  digits?: number;
  disabled?: boolean;
  onChange: (v: number) => void;
}) {
  const id = useId();
  const pct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  const shown = `${trim(value * scale, digits)}${unit}`;
  return (
    <div className="mk-field gap-1.5" data-disabled={disabled || undefined} inert={disabled}>
      <div className="mk-field-row">
        <label htmlFor={id}>{label}</label>
        <ValueInput
          label={`${label} value`}
          shown={shown}
          onCommit={(raw) => {
            const v = parseFloat(raw) / scale;
            if (Number.isFinite(v)) onChange(Math.min(max, Math.max(min, v)));
          }}
        />
      </div>
      <input
        id={id}
        type="range"
        className="mk-range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={shown}
        style={{ "--p": `${pct}%` } as CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

/** Swatches, a hex field, an optional "follow theme" chip and a native picker. */
export function ColorRow({
  label,
  value,
  swatches,
  onChange,
  allowAuto = false,
  action,
}: {
  label: string;
  value: string;
  swatches: readonly string[];
  onChange: (v: string) => void;
  allowAuto?: boolean;
  /** Extra control rendered next to the label. */
  action?: ReactNode;
}) {
  const current = value.toLowerCase();
  const isCustom = value !== "auto" && !swatches.some((s) => s.toLowerCase() === current);
  return (
    <div className="mk-field gap-2" role="group" aria-label={label}>
      <div className="mk-field-row">
        <span className="flex items-center gap-2">
          {label}
          {action}
        </span>
        <ValueInput
          label={`${label} hex value`}
          shown={value === "auto" ? "Theme" : value}
          onCommit={(raw) => {
            const v = raw.trim();
            const next = readHex(v.startsWith("#") ? v : `#${v}`, "");
            if (next) onChange(next);
          }}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {allowAuto && (
          <button
            type="button"
            className="mk-swatch relative overflow-hidden"
            data-active={value === "auto"}
            aria-pressed={value === "auto"}
            aria-label="Follow theme"
            title="Follow theme"
            onClick={() => onChange("auto")}
            style={{ background: "linear-gradient(135deg, #ffffff 50%, #18181b 50%)" }}
          />
        )}
        {swatches.map((c) => (
          <button
            key={c}
            type="button"
            className="mk-swatch"
            data-active={current === c.toLowerCase()}
            aria-pressed={current === c.toLowerCase()}
            aria-label={c}
            title={c}
            onClick={() => onChange(c)}
            style={{ background: c }}
          />
        ))}
        <label
          className="mk-swatch mk-swatch-custom relative grid place-items-center text-white"
          data-active={isCustom}
          title="Custom colour"
          style={{
            background: isCustom ? value : "conic-gradient(from 0deg, #ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ef4444)",
          }}
        >
          <Pipette size={12} strokeWidth={2.25} className="drop-shadow" aria-hidden />
          <input
            type="color"
            aria-label={`Custom ${label.toLowerCase()} colour`}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            value={value === "auto" ? "#ffffff" : value}
            onChange={(e) => onChange(e.target.value)}
          />
        </label>
      </div>
    </div>
  );
}

export function Section({
  title,
  onReset,
  actions,
  hint,
  children,
}: {
  title: ReactNode;
  onReset?: () => void;
  actions?: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mk-panel">
      <div className="mk-panel-head">
        <h2 className="mk-panel-title">{title}</h2>
        {actions}
        {onReset && (
          <button type="button" className="mk-icon-btn" onClick={onReset} aria-label={`Reset ${typeof title === "string" ? title.toLowerCase() : "section"}`} title="Reset">
            <RotateCcw size={14} />
          </button>
        )}
      </div>
      {hint && <p className="-mt-1.5 mb-4 text-[12.5px] leading-relaxed text-mk-muted">{hint}</p>}
      <div className="flex flex-col gap-3.5">{children}</div>
    </section>
  );
}

/** Choose one of a few options. */
export function Chips<T extends string>({
  label,
  value,
  options,
  onChange,
  fill = false,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  fill?: boolean;
}) {
  return (
    <div className="mk-field gap-2" role="group" aria-label={label}>
      <span className="mk-field-row">{label}</span>
      <div className="mk-chips">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className={`mk-chip ${fill ? "flex-1" : ""}`}
            data-active={value === o.value}
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer select-none items-center justify-between gap-3 text-[12.5px] text-mk-muted">
      <span>
        <span className="block text-mk-text">{label}</span>
        {hint && <span className="mt-0.5 block leading-relaxed">{hint}</span>}
      </span>
      <input type="checkbox" className="mk-check shrink-0" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}
