"use client";

import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { gradientToBg, type Gradient, type Mesh, type Spot, type Stop } from "./bg-lib";

const clamp = (v: number) => Math.min(100, Math.max(0, Math.round(v)));

/** Gradient bar: drag stops, click the track to add one, Delete to remove. */
export function StopBar({
  gradient,
  activeId,
  onPick,
  onMove,
  onAdd,
  onRemove,
}: {
  gradient: Gradient;
  activeId: number;
  onPick: (id: number) => void;
  onMove: (id: number, position: number) => void;
  onAdd: (position: number) => void;
  onRemove: (id: number) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const at = (clientX: number) => {
    const r = track.current!.getBoundingClientRect();
    return clamp(((clientX - r.left) / r.width) * 100);
  };
  const onKey = (s: Stop) => (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      onMove(s.id, clamp(s.position + (e.key === "ArrowLeft" ? -step : step)));
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      onRemove(s.id);
    }
  };
  return (
    <div className="px-[11px]">
      <div
        ref={track}
        className="relative h-9 cursor-copy rounded-[9px] before:absolute before:inset-y-0 before:-inset-x-[11px] before:-z-0 before:rounded-[9px] before:border before:border-mk-border before:[background:var(--bar)]"
        style={{ "--bar": gradientToBg({ ...gradient, type: "linear", angle: 90 }).layers[0].image } as React.CSSProperties}
        title="Click to add a stop"
        onClick={(e) => {
          if (e.target === e.currentTarget) onAdd(at(e.clientX));
        }}
      >
        {gradient.stops.map((s) => (
          <button
            key={s.id}
            type="button"
            className="mk-handle top-1/2"
            data-active={s.id === activeId}
            style={{ left: `${s.position}%`, background: s.color, zIndex: s.id === activeId ? 2 : 1 }}
            role="slider"
            aria-label={`Colour stop ${s.color}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={s.position}
            onFocus={() => onPick(s.id)}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              onPick(s.id);
            }}
            onPointerMove={(e: PointerEvent<HTMLButtonElement>) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) onMove(s.id, at(e.clientX));
            }}
            onKeyDown={onKey(s)}
          />
        ))}
      </div>
    </div>
  );
}

/** Mesh handles laid over the preview. Coordinates are percentages of it. */
export function MeshHandles({
  mesh,
  activeId,
  onPick,
  onMove,
  onRemove,
}: {
  mesh: Mesh;
  activeId: number;
  onPick: (id: number) => void;
  onMove: (id: number, x: number, y: number) => void;
  onRemove: (id: number) => void;
}) {
  const area = useRef<HTMLDivElement>(null);
  const onKey = (s: Spot) => (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (d) {
      e.preventDefault();
      onMove(s.id, clamp(s.x + d[0]), clamp(s.y + d[1]));
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      onRemove(s.id);
    }
  };
  return (
    <div ref={area} className="pointer-events-none absolute inset-0 z-[4]">
      {mesh.spots.map((s, i) => (
        <button
          key={s.id}
          type="button"
          className="mk-handle pointer-events-auto"
          data-active={s.id === activeId}
          // Corner spots stay fully inside the clipped preview.
          style={{ left: `clamp(14px, ${s.x}%, calc(100% - 14px))`, top: `clamp(14px, ${s.y}%, calc(100% - 14px))`, background: s.color, zIndex: s.id === activeId ? 2 : 1 }}
          aria-label={`Spot ${i + 1}, ${s.color}, at ${s.x}% ${s.y}%. Arrow keys move it, Delete removes it.`}
          onFocus={() => onPick(s.id)}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            onPick(s.id);
          }}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId) || !area.current) return;
            const r = area.current.getBoundingClientRect();
            onMove(s.id, clamp(((e.clientX - r.left) / r.width) * 100), clamp(((e.clientY - r.top) / r.height) * 100));
          }}
          onKeyDown={onKey(s)}
        />
      ))}
    </div>
  );
}
