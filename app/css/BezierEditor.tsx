"use client";

import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { bezierCss, sampleBezier, springAt, springDuration, type Bezier, type Spring } from "../lib/playground/easing";

/* Unit square with headroom above and below for overshoot. */
const W = 280;
const H = 200;
const PAD_X = 20;
const PAD_Y = 50;
const X = (v: number) => PAD_X + v * (W - PAD_X * 2);
const Y = (v: number) => H - PAD_Y - v * (H - PAD_Y * 2);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const round = (v: number) => Math.round(v * 100) / 100;

function Frame({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={label}>
      <rect x={X(0)} y={Y(1)} width={X(1) - X(0)} height={Y(0) - Y(1)} fill="var(--mk-surface-2)" stroke="var(--mk-border)" />
      <line x1={X(0)} y1={Y(0)} x2={X(1)} y2={Y(1)} stroke="var(--mk-border-strong)" strokeDasharray="3 4" />
      {children}
    </svg>
  );
}

export function BezierEditor({ value, onChange }: { value: Bezier; onChange: (v: Bezier) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [x1, y1, x2, y2] = value;

  const move = (i: 0 | 1, x: number, y: number) => {
    const next: Bezier = [...value];
    next[i * 2] = round(clamp(x, 0, 1));
    next[i * 2 + 1] = round(clamp(y, -0.4, 1.4));
    onChange(next);
  };
  const onDrag = (i: 0 | 1) => (e: PointerEvent<HTMLButtonElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId) || !box.current) return;
    const r = box.current.getBoundingClientRect();
    const vx = ((e.clientX - r.left) / r.width) * W;
    const vy = ((e.clientY - r.top) / r.height) * H;
    move(i, (vx - PAD_X) / (W - PAD_X * 2), (H - PAD_Y - vy) / (H - PAD_Y * 2));
  };
  const onKey = (i: 0 | 1) => (e: KeyboardEvent) => {
    const s = e.shiftKey ? 0.1 : 0.02;
    const d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key];
    if (!d) return;
    e.preventDefault();
    move(i, value[i * 2] + d[0], value[i * 2 + 1] + d[1]);
  };

  const curve = Array.from({ length: 61 }, (_, i) => `${X(i / 60).toFixed(1)},${Y(sampleBezier(value, i / 60)).toFixed(1)}`).join(" ");
  const points = [
    [x1, y1],
    [x2, y2],
  ];
  return (
    <div ref={box} className="relative select-none">
      <Frame label={`Easing curve ${bezierCss(value)}`}>
        <line x1={X(0)} y1={Y(0)} x2={X(x1)} y2={Y(y1)} stroke="var(--mk-accent)" strokeWidth={1.5} opacity={0.6} />
        <line x1={X(1)} y1={Y(1)} x2={X(x2)} y2={Y(y2)} stroke="var(--mk-accent)" strokeWidth={1.5} opacity={0.6} />
        <polyline points={curve} fill="none" stroke="var(--mk-text)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      </Frame>
      {points.map(([px, py], i) => (
        <button
          key={i}
          type="button"
          className="mk-handle"
          style={{ left: `${(X(px) / W) * 100}%`, top: `${(Y(py) / H) * 100}%`, background: "var(--mk-accent)", width: 18, height: 18, margin: "-9px 0 0 -9px" }}
          aria-label={`Control point ${i + 1}: ${px}, ${py}. Use the arrow keys to move it.`}
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={onDrag(i as 0 | 1)}
          onKeyDown={onKey(i as 0 | 1)}
        />
      ))}
    </div>
  );
}

export function SpringCurve({ value }: { value: Spring }) {
  const total = springDuration(value);
  const curve = Array.from({ length: 121 }, (_, i) => `${X(i / 120).toFixed(1)},${Y(springAt(value, (total * i) / 120)).toFixed(1)}`).join(" ");
  return (
    <Frame label={`Spring that settles in ${Math.round(total * 1000)} milliseconds`}>
      <polyline points={curve} fill="none" stroke="var(--mk-text)" strokeWidth={2.5} strokeLinejoin="round" />
    </Frame>
  );
}
