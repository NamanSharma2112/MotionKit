"use client";

import { useEffect, useId, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "../lib/useReducedMotion";
import { Image as ImageIcon, Pencil, Plus, Trash2, Type } from "lucide-react";
import SegmentedTabs from "../compoents/ui/SegmentedTabs";
import Actions, { SharedNotice } from "../compoents/playground/Actions";
import CodeOutput, { type CodeFormat } from "../compoents/playground/CodeOutput";
import { Chips, ColorRow, Range, Section } from "../compoents/playground/controls";
import { usePlayground } from "../compoents/playground/usePlayground";
import { wcagLevel } from "../lib/playground/color";
import { canvasToBlob, downloadBlob, loadImage } from "../lib/playground/download";
import { createPlaygroundStore } from "../lib/playground/store";
import { MeshHandles, StopBar } from "./editors";
import {
  DEFAULT_DOC,
  MAX_SPOTS,
  MAX_STOPS,
  PRESETS,
  bgToImageUrl,
  buildCss,
  buildReact,
  buildTailwind,
  canDrift,
  colorAt,
  customize,
  docToBg,
  driftPositions,
  parseDoc,
  presetOf,
  randomDoc,
  worstContrast,
  type Doc,
  type Gradient,
  type Grid,
  type Kind,
  type Mesh,
  type Spot,
  type Stop,
} from "./bg-lib";
import { bgToStyle, type Bg, type Preset } from "./presets";

const store = createPlaygroundStore<Doc>({ key: "motionkit:background:v1", defaults: DEFAULT_DOC, parse: parseDoc });

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const COLORS = ["#6366f1", "#a855f7", "#ec4899", "#f97316", "#facc15", "#10b981", "#06b6d4", "#ffffff"];
const LINE_SWATCHES = ["#6b7280", "#ffffff", "#0b0b0c", "#1f6bff", "#a855f7"];
const BG_SWATCHES = ["#0e0e10", "#ffffff", "#f6f6f7", "#0b1020", "#1e3a5f"];

const SIZES = [
  { value: "1920x1080", label: "Desktop, 1920 × 1080" },
  { value: "3840x2160", label: "4K, 3840 × 2160" },
  { value: "1200x630", label: "Social card, 1200 × 630" },
  { value: "1080x1350", label: "Portrait post, 1080 × 1350" },
  { value: "1290x2796", label: "Phone, 1290 × 2796" },
] as const;

async function paint(bg: Bg, width: number, height: number, fallback?: string): Promise<CanvasRenderingContext2D> {
  const img = await loadImage(bgToImageUrl(bg, width, height, fallback));
  await img.decode().catch(() => undefined);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: width < 200 });
  if (!ctx) throw new Error("Canvas is not available in this browser");
  ctx.drawImage(img, 0, 0);
  return ctx;
}

/** Worst-case contrast of white and near-black text, measured from real pixels. */
function useContrast(bg: Bg) {
  const [result, setResult] = useState<{ light: number; dark: number } | null>(null);
  const key = JSON.stringify(bg);
  useEffect(() => {
    let stale = false;
    const timer = setTimeout(async () => {
      try {
        const page = getComputedStyle(document.documentElement).getPropertyValue("--mk-surface").trim() || "#ffffff";
        const { data } = (await paint(JSON.parse(key) as Bg, 96, 54, page)).getImageData(0, 0, 96, 54);
        if (!stale) setResult({ light: worstContrast(data, "#ffffff"), dark: worstContrast(data, "#0b0b0c") });
      } catch {
        if (!stale) setResult(null); // some browsers refuse to read this canvas
      }
    }, 180);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [key]);
  return result;
}

function PresetGrid({ presets, activeId, onPick }: { presets: Preset[]; activeId: string | null; onPick: (p: Preset) => void }) {
  const groups = [...new Set(presets.map((p) => p.group))];
  return (
    <div className="flex flex-col gap-5">
      {groups.map((g) => (
        <div key={g}>
          {groups.length > 1 && <p className="mk-section-label">{g}</p>}
          <div className="grid grid-cols-3 gap-2">
            {presets
              .filter((p) => p.group === g)
              .map((p) => (
                <button key={p.id} type="button" className="mk-option" data-active={activeId === p.id} onClick={() => onPick(p)} aria-pressed={activeId === p.id}>
                  <span className="block h-14 w-full rounded-[9px] border border-mk-border" style={bgToStyle(p.bg, "var(--mk-surface-2)")} />
                  <span className="mk-option-title truncate">{p.name}</span>
                </button>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ContrastBadge({ label, ratio }: { label: string; ratio: number }) {
  const level = wcagLevel(ratio);
  return (
    <span className="flex items-center justify-between gap-3">
      <span>{label}</span>
      <span className="flex items-center gap-2">
        <span className="mk-value">{ratio.toFixed(1)}:1</span>
        <span
          className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${
            level === "Fail" ? "bg-[#dc2626]/10 text-[#b91c1c] dark:text-[#fca5a5]" : level === "AA large" ? "bg-[#d97706]/12 text-[#92400e] dark:text-[#fcd34d]" : "bg-[#16a34a]/12 text-[#166534] dark:text-[#86efac]"
          }`}
        >
          {level}
        </span>
      </span>
    </span>
  );
}

function ImageExport({ bg, name }: { bg: Bg; name: string }) {
  const id = useId();
  const [size, setSize] = useState<string>(SIZES[0].value);
  const [status, setStatus] = useState<"idle" | "busy" | "failed">("idle");
  const save = async () => {
    setStatus("busy");
    try {
      const [w, h] = size.split("x").map(Number);
      const ctx = await paint(bg, w, h);
      downloadBlob(await canvasToBlob(ctx.canvas), `${name}-${size}.png`);
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  };
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-mk-border pt-4">
      <label htmlFor={id} className="text-[12.5px] text-mk-muted">
        Image
      </label>
      <select id={id} className="mk-input w-auto!" value={size} onChange={(e) => setSize(e.target.value)}>
        {SIZES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      <button type="button" className="mk-btn mk-btn-ghost mk-btn-sm" onClick={save} disabled={status === "busy"}>
        <ImageIcon size={14} /> {status === "busy" ? "Rendering…" : "Download PNG"}
      </button>
      {status === "failed" && (
        <span role="alert" className="text-[12.5px] text-mk-muted">
          This browser blocked the image export. Try Chrome or Firefox.
        </span>
      )}
    </div>
  );
}

export default function BackgroundStudio() {
  const reduceMotion = useReducedMotion();
  const { state: doc, canUndo, canRedo, fromLink } = usePlayground(store);
  const [sample, setSample] = useState(false);
  const [activeStop, setActiveStop] = useState(1);
  const [activeSpot, setActiveSpot] = useState(1);

  const { kind, gradient, mesh, grid } = doc;
  const preset = presetOf(doc);
  const mode = preset ? "presets" : "custom";
  const bg = docToBg(doc);
  const contrast = useContrast(bg);
  const editable = preset ? customize(doc) : null;

  const patch = (next: Partial<Doc>, tag: string | null = null) => store.set((d) => ({ ...d, ...next }), tag);
  const setGradient = (next: Partial<Gradient>, tag: string | null = null) => store.set((d) => ({ ...d, gradient: { ...d.gradient, ...next } }), tag);
  const setMesh = (next: Partial<Mesh>, tag: string | null = null) => store.set((d) => ({ ...d, mesh: { ...d.mesh, ...next } }), tag);
  const setGrid = (next: Partial<Grid>, tag: string | null = null) => store.set((d) => ({ ...d, grid: { ...d.grid, ...next } }), tag);

  const openCustom = () => {
    if (editable) {
      store.set(editable);
      setActiveStop(editable.gradient.stops[0].id);
      setActiveSpot(editable.mesh.spots[0].id);
    } else patch({ preset: null });
  };

  /* Gradient stops */
  const stop = gradient.stops.find((s) => s.id === activeStop) ?? gradient.stops[0];
  const updateStop = (id: number, next: Partial<Stop>, tag: string) => setGradient({ stops: gradient.stops.map((s) => (s.id === id ? { ...s, ...next } : s)) }, tag);
  const addStop = (position: number) => {
    if (gradient.stops.length >= MAX_STOPS) return;
    const id = Math.max(...gradient.stops.map((s) => s.id)) + 1;
    setGradient({ stops: [...gradient.stops, { id, color: colorAt(gradient.stops, position), position }] });
    setActiveStop(id);
  };
  const removeStop = (id: number) => {
    if (gradient.stops.length > 2) setGradient({ stops: gradient.stops.filter((s) => s.id !== id) });
  };
  const widestGap = () => {
    const at = gradient.stops.map((s) => s.position).sort((a, b) => a - b);
    let best = [at[0], at[at.length - 1]];
    for (let i = 1; i < at.length; i++) if (i === 1 || at[i] - at[i - 1] > best[1] - best[0]) best = [at[i - 1], at[i]];
    return Math.round((best[0] + best[1]) / 2);
  };

  /* Mesh spots */
  const spot = mesh.spots.find((s) => s.id === activeSpot) ?? mesh.spots[0];
  const updateSpot = (id: number, next: Partial<Spot>, tag: string) => setMesh({ spots: mesh.spots.map((s) => (s.id === id ? { ...s, ...next } : s)) }, tag);
  const addSpot = () => {
    const id = Math.max(...mesh.spots.map((s) => s.id)) + 1;
    setMesh({ spots: [...mesh.spots, { id, x: 50, y: 50, color: COLORS[id % (COLORS.length - 1)], size: 45 }] });
    setActiveSpot(id);
  };
  const removeSpot = (id: number) => {
    if (mesh.spots.length > 1) setMesh({ spots: mesh.spots.filter((s) => s.id !== id) });
  };

  const drifting = doc.drift > 0 && canDrift(doc);
  const [driftFrom, driftTo] = driftPositions(doc);
  const previewStyle = {
    ...bgToStyle(bg, "var(--mk-surface)"),
    ...(drifting
      ? { "--bg-from": driftFrom, "--bg-to": driftTo, backgroundPosition: driftFrom, animation: reduceMotion ? undefined : `mk-bg-drift ${doc.drift}s ease-in-out infinite alternate` }
      : {}),
  } as CSSProperties;

  const formats: CodeFormat[] = [
    { id: "css", label: "CSS", code: () => buildCss(doc), file: "background.css", mime: "text/css", wrap: true },
    { id: "tailwind", label: "Tailwind", code: () => buildTailwind(doc), file: "background.html", wrap: true },
    { id: "react", label: "React", code: () => buildReact(doc), file: "Background.tsx", wrap: true },
  ];

  return (
    <>
      <div className="mk-page-head-row mb-8 mt-0!">
        <SegmentedTabs<Kind>
          label="Background type"
          value={kind}
          onChange={(k) => patch({ kind: k, preset: preset || k === "grid" ? PRESETS[k][0].id : null })}
          items={[
            { value: "gradient", label: "Gradients" },
            { value: "mesh", label: "Mesh" },
            { value: "grid", label: "Grids" },
          ]}
        />
        <SegmentedTabs
          label="Editor"
          value={mode}
          onChange={(m) => (m === "custom" ? openCustom() : patch({ preset: PRESETS[kind][0].id }))}
          items={[
            { value: "presets", label: "Presets" },
            { value: "custom", label: "Custom" },
          ]}
        />
      </div>

      <SharedNotice show={fromLink} onUndo={store.undo} onDismiss={store.dismissLink} />

      <div className="mk-workspace">
        {/* ── Preview + output ── */}
        <div className="mk-stack-col lg:sticky lg:top-20">
          <div className="mk-toolbar" role="toolbar" aria-label="Preview">
            <button
              type="button"
              className="mk-tool"
              data-active={sample}
              aria-pressed={sample}
              onClick={() => setSample((v) => !v)}
              title="Check how text and cards sit on top"
            >
              <Type size={15} />
              <span>Sample content</span>
            </button>
            {preset && (
              <button type="button" className="mk-tool" onClick={openCustom} disabled={!editable} title={editable ? "Edit this preset" : "This preset uses layers the editor cannot change"}>
                <Pencil size={15} />
                <span className="max-sm:hidden">Edit preset</span>
              </button>
            )}
            <Actions
              canUndo={canUndo}
              canRedo={canRedo}
              onUndo={store.undo}
              onRedo={store.redo}
              onRandomize={() => store.set((d) => randomDoc(d))}
              onReset={() => store.set(DEFAULT_DOC)}
              shareUrl={store.shareUrl}
            />
          </div>

          <div className="relative aspect-video w-full overflow-hidden rounded-[20px] border border-mk-border bg-mk-surface shadow-mk-sm">
            <AnimatePresence initial={false}>
              <motion.div
                // Presets crossfade; custom edits update in place so sliders stay immediate.
                key={preset ? `${kind}-${preset.id}` : `custom-${kind}`}
                className="absolute inset-0"
                style={previewStyle}
                initial={{ opacity: 0, zIndex: 1 }}
                animate={{ opacity: 1, zIndex: 1 }}
                exit={{ opacity: 1, zIndex: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.25, ease: EASE_OUT }}
              />
            </AnimatePresence>

            {sample && (
              <div className="pointer-events-none absolute inset-0 z-[2] flex flex-col items-center justify-center gap-4 p-6 text-center max-sm:gap-2 max-sm:p-3">
                <p className={`m-0 text-[clamp(1.2rem,3.4vw,2.4rem)] font-semibold tracking-[-0.03em] ${(contrast?.light ?? 0) >= (contrast?.dark ?? 1) ? "text-white" : "text-[#0b0b0c]"}`}>
                  Ship something lovely
                </p>
                <div className="max-w-[320px] rounded-2xl border border-white/40 bg-white/70 px-5 py-4 text-[#0b0b0c] shadow-mk-md backdrop-blur-md max-sm:hidden">
                  <p className="m-0 text-[15px] font-semibold tracking-[-0.02em]">A card on top</p>
                  <p className="m-0 mt-1 text-[13px] text-[#4b4b50]">Check how text and cards sit on the background.</p>
                </div>
              </div>
            )}

            {!preset && kind === "mesh" && !sample && (
              <MeshHandles
                mesh={mesh}
                activeId={spot.id}
                onPick={setActiveSpot}
                onMove={(id, x, y) => updateSpot(id, { x, y }, `spot.${id}`)}
                onRemove={removeSpot}
              />
            )}
          </div>

          <CodeOutput formats={formats}>
            <ImageExport bg={bg} name={preset?.id ?? `custom-${kind}`} />
          </CodeOutput>
        </div>

        {/* ── Side panel ── */}
        <aside className="mk-stack-col" aria-label="Controls">
          {preset ? (
            <Section title={kind === "gradient" ? "Gradient presets" : kind === "mesh" ? "Mesh presets" : "Grid presets"} actions={<span className="mk-badge">{PRESETS[kind].length}</span>}>
              <PresetGrid presets={PRESETS[kind]} activeId={doc.preset} onPick={(p) => patch({ preset: p.id })} />
            </Section>
          ) : kind === "gradient" ? (
            <Section title="Custom gradient">
              <Chips
                label="Type"
                fill
                value={gradient.type}
                onChange={(type) => setGradient({ type })}
                options={[
                  { value: "linear", label: "Linear" },
                  { value: "radial", label: "Radial" },
                  { value: "conic", label: "Conic" },
                ]}
              />
              <div className="mk-field">
                <div className="mk-field-row">
                  <span>Colour stops</span>
                  <button type="button" className="mk-btn mk-btn-ghost mk-btn-sm h-7! px-2.5!" onClick={() => addStop(widestGap())} disabled={gradient.stops.length >= MAX_STOPS}>
                    <Plus size={13} /> Add
                  </button>
                </div>
                <StopBar
                  gradient={gradient}
                  activeId={stop.id}
                  onPick={setActiveStop}
                  onMove={(id, position) => updateStop(id, { position }, `stop.${id}`)}
                  onAdd={addStop}
                  onRemove={removeStop}
                />
              </div>
              <div className="flex flex-col gap-4 rounded-[14px] border border-mk-border bg-mk-surface-2 p-3">
                <ColorRow
                  label="Stop colour"
                  value={stop.color}
                  onChange={(color) => updateStop(stop.id, { color }, `stop.${stop.id}.color`)}
                  swatches={COLORS}
                  action={
                    <button type="button" className="text-mk-faint transition-colors hover:text-mk-text disabled:opacity-40" onClick={() => removeStop(stop.id)} disabled={gradient.stops.length <= 2} aria-label="Remove stop" title="Remove stop">
                      <Trash2 size={13} />
                    </button>
                  }
                />
                <Range label="Position" value={stop.position} onChange={(position) => updateStop(stop.id, { position }, `stop.${stop.id}`)} min={0} max={100} unit="%" />
              </div>
              {gradient.type !== "radial" && <Range label="Angle" value={gradient.angle} onChange={(angle) => setGradient({ angle }, "angle")} min={0} max={360} unit="°" />}
              {gradient.type !== "linear" && (
                <div className="grid grid-cols-2 gap-x-4">
                  <Range label="Centre X" value={gradient.x} onChange={(x) => setGradient({ x }, "gx")} min={0} max={100} unit="%" />
                  <Range label="Centre Y" value={gradient.y} onChange={(y) => setGradient({ y }, "gy")} min={0} max={100} unit="%" />
                </div>
              )}
              <Chips
                label="Blend colours in"
                fill
                value={gradient.blend}
                onChange={(blend) => setGradient({ blend })}
                options={[
                  { value: "srgb", label: "sRGB" },
                  { value: "oklab", label: "OKLab" },
                  { value: "oklch", label: "OKLCH" },
                ]}
              />
              {gradient.blend !== "srgb" && (
                <p className="m-0 text-[12.5px] leading-relaxed text-mk-muted">
                  {gradient.blend === "oklab" ? "Even brightness with no muddy middle." : "Travels around the colour wheel, so the middle stays vivid."} Needs a browser from 2023 or later.
                </p>
              )}
            </Section>
          ) : kind === "mesh" ? (
            <Section
              title="Custom mesh"
              hint="Drag the dots on the preview."
              actions={
                <button type="button" className="mk-btn mk-btn-ghost mk-btn-sm h-7! px-2.5!" onClick={addSpot} disabled={mesh.spots.length >= MAX_SPOTS}>
                  <Plus size={13} /> Add spot
                </button>
              }
            >
              <div className="flex flex-col gap-4 rounded-[14px] border border-mk-border bg-mk-surface-2 p-3">
                <ColorRow
                  label={`Spot ${mesh.spots.indexOf(spot) + 1}`}
                  value={spot.color}
                  onChange={(color) => updateSpot(spot.id, { color }, `spot.${spot.id}.color`)}
                  swatches={COLORS}
                  action={
                    <button type="button" className="text-mk-faint transition-colors hover:text-mk-text disabled:opacity-40" onClick={() => removeSpot(spot.id)} disabled={mesh.spots.length <= 1} aria-label="Remove spot" title="Remove spot">
                      <Trash2 size={13} />
                    </button>
                  }
                />
                <Range label="Reach" value={spot.size} onChange={(size) => updateSpot(spot.id, { size }, `spot.${spot.id}.size`)} min={5} max={100} unit="%" />
                <div className="grid grid-cols-2 gap-x-4">
                  <Range label="X" value={spot.x} onChange={(x) => updateSpot(spot.id, { x }, `spot.${spot.id}`)} min={0} max={100} unit="%" />
                  <Range label="Y" value={spot.y} onChange={(y) => updateSpot(spot.id, { y }, `spot.${spot.id}`)} min={0} max={100} unit="%" />
                </div>
              </div>
              <ColorRow label="Base colour" value={mesh.base} onChange={(base) => setMesh({ base }, "base")} swatches={BG_SWATCHES} />
            </Section>
          ) : (
            <Section title="Custom grid">
              <Chips
                label="Pattern"
                value={grid.pattern}
                onChange={(pattern) => setGrid({ pattern })}
                options={[
                  { value: "dot", label: "Dots" },
                  { value: "line", label: "Lines" },
                  { value: "cross", label: "Cross" },
                  { value: "diagonal", label: "Diagonal" },
                  { value: "checker", label: "Checker" },
                ]}
              />
              <Range label="Cell size" value={grid.cell} onChange={(cell) => setGrid({ cell }, "cell")} min={8} max={96} step={2} />
              {grid.pattern !== "checker" && <Range label={grid.pattern === "dot" ? "Dot size" : "Line width"} value={grid.width} onChange={(width) => setGrid({ width }, "width")} min={1} max={6} step={0.5} />}
              <Range label="Opacity" value={grid.opacity} onChange={(opacity) => setGrid({ opacity }, "opacity")} min={5} max={100} unit="%" />
              <Chips
                label="Fade out"
                value={grid.fade}
                onChange={(fade) => setGrid({ fade })}
                options={[
                  { value: "none", label: "None" },
                  { value: "center", label: "Edges" },
                  { value: "bottom", label: "Bottom" },
                  { value: "top", label: "Top" },
                ]}
              />
              <ColorRow label="Pattern colour" value={grid.color} onChange={(color) => setGrid({ color }, "color")} swatches={LINE_SWATCHES} />
              <ColorRow label="Background" value={grid.bg} onChange={(v) => setGrid({ bg: v }, "gridbg")} swatches={BG_SWATCHES} />
            </Section>
          )}

          <Section title="Finish">
            <Range label="Grain" value={doc.grain} onChange={(grain) => patch({ grain }, "grain")} min={0} max={60} unit="%" />
            {canDrift(doc) && (
              <>
                <Range label="Drift, seconds per pass" value={doc.drift} onChange={(drift) => patch({ drift }, "drift")} min={0} max={60} unit="s" />
                {drifting && reduceMotion && <p className="m-0 text-[12.5px] leading-relaxed text-mk-muted">Reduced motion is on, so the preview holds still. The code still includes the animation.</p>}
              </>
            )}
          </Section>

          {contrast && (
            <Section title="Text contrast" hint="Worst case across the whole background, measured against WCAG 2.">
              <div className="flex flex-col gap-2 text-[12.5px] text-mk-muted">
                <ContrastBadge label="White text" ratio={contrast.light} />
                <ContrastBadge label="Black text" ratio={contrast.dark} />
              </div>
            </Section>
          )}
        </aside>
      </div>
    </>
  );
}
