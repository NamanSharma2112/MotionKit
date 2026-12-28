"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useReducedMotion } from "../lib/useReducedMotion";
import { MousePointerClick, Pause, Play, SquareDashed } from "lucide-react";
import SegmentedTabs from "../compoents/ui/SegmentedTabs";
import Actions, { SharedNotice } from "../compoents/playground/Actions";
import CodeOutput, { type CodeFormat } from "../compoents/playground/CodeOutput";
import { Chips, ColorRow, Range, Section } from "../compoents/playground/controls";
import { usePlayground } from "../compoents/playground/usePlayground";
import { createPlaygroundStore } from "../lib/playground/store";
import { BezierEditor, SpringCurve } from "./BezierEditor";
import {
  DEFAULTS,
  DEFAULT_DOC,
  EASINGS,
  GROUP_KEYS,
  LIMITS,
  PRESETS,
  SPRINGS,
  STATES,
  SWATCHES,
  backgroundOf,
  borderOf,
  buildCss,
  buildMotion,
  buildTailwind,
  durationMs,
  easingCss,
  filterOf,
  gradientChanges,
  paddingFor,
  parseDoc,
  presetDoc,
  randomDoc,
  resetGroup,
  resolve,
  setProp,
  shadowOf,
  transformOf,
  type Doc,
  type Fill,
  type Group,
  type NumericKey,
  type Preset,
  type Props,
  type StateName,
  type Timing,
} from "./css-lib";

const store = createPlaygroundStore<Doc>({ key: "motionkit:css:v1", defaults: DEFAULT_DOC, parse: parseDoc });

const HOLD = 700; // pause at each end of the loop, ms

const STATE_LABEL: Record<StateName, string> = { base: "Base", hover: "Hover", press: "Pressed", enter: "Enter" };
const STATE_HINT: Record<StateName, string> = {
  base: "The resting look. Hover, press or play the element to try the other states.",
  hover: "Changes on top of Base while the pointer is over the element.",
  press: "Changes on top of Hover while the element is held down.",
  enter: "Where the element animates in from when it first appears.",
};

const styleOf = (p: Props, keep?: ReadonlySet<string>): CSSProperties => ({
  width: p.width,
  height: p.height,
  borderRadius: p.radius,
  border: borderOf(p),
  background: backgroundOf(p),
  boxShadow: shadowOf(p),
  transform: transformOf(p, keep),
  filter: filterOf(p, keep),
  opacity: p.opacity,
});

const TRANSITIONED = "transform, filter, opacity, border-radius, border-width, width, height, box-shadow, background-color";

function PresetTile({ preset, active, onPick }: { preset: Preset; active: boolean; onPick: () => void }) {
  return (
    <button type="button" className="mk-option" data-active={active} aria-pressed={active} onClick={onPick}>
      <span className="grid h-[64px] place-items-center overflow-hidden rounded-[10px] bg-mk-surface-2">
        <span className="grid size-[260px] shrink-0 scale-[0.24] place-items-center">
          <span className="block" style={styleOf({ ...DEFAULTS, ...preset.base })} />
        </span>
      </span>
      <span className="mk-option-title">{preset.name}</span>
      <span className="mk-option-desc">{preset.desc}</span>
    </button>
  );
}

export default function CssPlayground() {
  const reduce = useReducedMotion();
  const { state: doc, canUndo, canRedo, fromLink } = usePlayground(store);
  const [tab, setTab] = useState<StateName>("base");
  const [looping, setLooping] = useState(false);
  const [atTarget, setAtTarget] = useState(true);
  const [outline, setOutline] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [soft, setSoft] = useState(false);
  const softTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const element = useRef<HTMLButtonElement>(null);

  const { timing } = doc;
  const duration = durationMs(timing);
  const easing = useMemo(() => easingCss(timing), [timing]);
  const running = looping && !reduce;

  // On Base there is no second state of its own, so the loop shows the first one that differs.
  const target: StateName = tab !== "base" ? tab : (["hover", "press", "enter"] as const).find((s) => Object.keys(doc[s]).length) ?? "hover";

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setAtTarget((v) => !v), duration + HOLD);
    return () => clearInterval(id);
  }, [running, duration]);

  useEffect(() => () => clearTimeout(softTimer.current), []);

  /** Ease discrete jumps (presets, resets); slider drags stay 1:1. */
  const softly = () => {
    if (reduce) return;
    setSoft(true);
    clearTimeout(softTimer.current);
    softTimer.current = setTimeout(() => setSoft(false), 320);
  };

  const set = <K extends keyof Props>(key: K, v: Props[K]) => store.set((d) => setProp(d, tab, key, v), `${tab}.${key}`);
  const setTiming = (patch: Partial<Timing>, tag: string | null = null) => store.set((d) => ({ ...d, timing: { ...d.timing, ...patch } }), tag);
  const load = (next: Doc) => {
    softly();
    store.set(next);
  };
  const reset = (g: Group) => {
    softly();
    store.set((d) => resetGroup(d, tab, g));
  };

  const playEnter = () => {
    if (!element.current || !Object.keys(doc.enter).length) return;
    const keyframe = (s: StateName) =>
      Object.fromEntries(
        Object.entries(styleOf(resolve(doc, s), paddingFor(doc)))
          .filter(([k]) => k !== "background")
          .map(([k, v]) => [k, typeof v === "number" && k !== "opacity" ? `${v}px` : v]),
      ) as Keyframe;
    try {
      element.current.animate([keyframe("enter"), keyframe("base")], { duration: reduce ? 0 : duration, delay: timing.delay, easing, fill: "backwards" });
    } catch {
      /* linear() easing is missing in older browsers; the element just appears */
    }
  };

  const live: StateName = running ? (atTarget ? target : "base") : tab !== "base" ? tab : pressed ? "press" : hovered ? "hover" : "base";
  const props = resolve(doc, tab);
  const elementStyle: CSSProperties = {
    ...styleOf(resolve(doc, live), paddingFor(doc)),
    ...(resolve(doc, live).fill === "solid" ? { background: undefined, backgroundColor: resolve(doc, live).c1 } : {}),
    transitionProperty: TRANSITIONED,
    transitionDuration: reduce ? "0ms" : running || tab === "base" ? `${duration}ms` : soft ? "280ms" : "0ms",
    transitionTimingFunction: running || tab === "base" ? easing : "var(--ease-out)",
  };

  const formats: CodeFormat[] = [
    { id: "css", label: "CSS", code: () => buildCss(doc), file: "element.css", mime: "text/css" },
    { id: "tailwind", label: "Tailwind", code: () => buildTailwind(doc), file: "element.html", wrap: true, note: "Uses arbitrary values, so it works with Tailwind v3 and v4 without touching your config." },
    { id: "motion", label: "Motion", code: () => buildMotion(doc), file: "Element.tsx", note: "Needs the motion package: npm install motion" },
  ];

  /** A slider bound to one numeric property of the state being edited. */
  const slider = (key: NumericKey, label: string, extra: { step?: number; unit?: string; scale?: number } = {}) => (
    <Range label={label} value={props[key]} min={LIMITS[key][0]} max={LIMITS[key][1]} onChange={(v) => set(key, v)} {...extra} />
  );
  const canReset = (g: Group) => (tab === "base" ? GROUP_KEYS[g].some((k) => doc.base[k] !== DEFAULTS[k]) : GROUP_KEYS[g].some((k) => k in doc[tab]));
  const presetName = useMemo(() => {
    const now = JSON.stringify(doc);
    return PRESETS.find((p) => JSON.stringify(presetDoc(p)) === now)?.name ?? null;
  }, [doc]);

  return (
    <>
      <SharedNotice show={fromLink} onUndo={store.undo} onDismiss={store.dismissLink} />
      <div className="mk-workspace">
        {/* ── Left: preview + code ── */}
        <div className="mk-stack-col lg:sticky lg:top-20">
          <div className="mk-toolbar" role="toolbar" aria-label="Preview">
            <button
              type="button"
              className="mk-tool"
              data-active={looping}
              aria-pressed={looping}
              onClick={() => {
                setAtTarget(!looping);
                setLooping(!looping);
              }}
              title="Loop between Base and the state you are editing"
            >
              {looping ? <Pause size={15} /> : <Play size={15} />}
              Loop
            </button>
            <button type="button" className="mk-tool" onClick={playEnter} disabled={!Object.keys(doc.enter).length} title="Replay the enter animation">
              <MousePointerClick size={15} />
              <span className="max-sm:hidden">Play enter</span>
            </button>
            <span className="mk-toolbar-sep" />
            <button
              type="button"
              className="mk-tool"
              data-active={outline}
              aria-pressed={outline}
              aria-label="Show layout box"
              onClick={() => setOutline((v) => !v)}
              title="Show the untransformed layout box"
            >
              <SquareDashed size={15} />
              <span className="max-sm:hidden">Layout box</span>
            </button>
            <Actions
              canUndo={canUndo}
              canRedo={canRedo}
              onUndo={store.undo}
              onRedo={store.redo}
              onRandomize={() => load(randomDoc())}
              onReset={() => load(DEFAULT_DOC)}
              shareUrl={store.shareUrl}
            />
          </div>

          {looping && reduce && (
            <p className="mk-tip m-0">Reduced motion is on, so the loop is paused. The transition is still included in the exported code.</p>
          )}

          <div className="mk-canvas grid h-[clamp(320px,calc(100svh-380px),620px)] place-items-center max-sm:h-[340px]">
            <div className="pointer-events-none absolute left-3 top-3 z-[1] flex gap-1.5">
              <span className="mk-badge">{STATE_LABEL[live]}</span>
              <span className="mk-badge">
                {Math.round(resolve(doc, live).width)}×{Math.round(resolve(doc, live).height)}
              </span>
            </div>

            {outline && (
              <span
                aria-hidden
                className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border-[1.5px] border-dashed border-mk-border-strong"
                style={{ width: doc.base.width, height: doc.base.height, borderRadius: doc.base.radius }}
              />
            )}

            <button
              ref={element}
              type="button"
              className="relative grid shrink-0 cursor-pointer select-none place-items-center text-[13px] font-semibold tracking-tight text-white/90 outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mk-accent"
              style={elementStyle}
              aria-label="Preview element. Hover or press it to try its states."
              onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
              onPointerLeave={() => {
                setHovered(false);
                setPressed(false);
              }}
              onPointerDown={() => setPressed(true)}
              onPointerUp={() => setPressed(false)}
              onPointerCancel={() => setPressed(false)}
            >
              .element
            </button>
          </div>

          <CodeOutput formats={formats}>
            {gradientChanges(doc) && (
              <p className="mb-0 mt-3 text-[12.5px] leading-relaxed text-mk-muted">
                Browsers cannot transition between gradients, so that change is instant. Use a solid fill in every state for a smooth colour fade.
              </p>
            )}
          </CodeOutput>
        </div>

        {/* ── Right: controls ── */}
        <aside className="mk-stack-col" aria-label="Controls">
          <Section title="Presets">
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map((p) => (
                <PresetTile key={p.name} preset={p} active={presetName === p.name} onPick={() => load(presetDoc(p))} />
              ))}
            </div>
          </Section>

          <section className="mk-panel">
            <div className="mk-code-tabs">
              <SegmentedTabs
                label="State to edit"
                size="sm"
                value={tab}
                onChange={setTab}
                items={STATES.map((s) => ({
                  value: s,
                  label: (
                    <>
                      {STATE_LABEL[s]}
                      {s !== "base" && Object.keys(doc[s]).length > 0 && <span className="size-1.5 rounded-full bg-mk-accent" title="Has changes" />}
                    </>
                  ),
                }))}
              />
            </div>
            <p className="mb-0 mt-3 text-[12.5px] leading-relaxed text-mk-muted">{STATE_HINT[tab]}</p>
          </section>

          <Section title="Shape" onReset={canReset("shape") ? () => reset("shape") : undefined}>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
              {slider("width", "Width")}
              {slider("height", "Height")}
              {slider("radius", "Radius")}
              {slider("borderWidth", "Border")}
            </div>
            {props.borderWidth > 0 && <ColorRow label="Border colour" value={props.borderColor} swatches={["#ffffff", ...SWATCHES.slice(0, 7)]} onChange={(v) => set("borderColor", v)} />}
          </Section>

          <Section title="Transform" onReset={canReset("transform") ? () => reset("transform") : undefined}>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
              {slider("tx", "Move X")}
              {slider("ty", "Move Y")}
              {slider("scale", "Scale", { step: 0.01, unit: "×" })}
              {slider("rotate", "Rotate", { unit: "°" })}
              {slider("rotateX", "Tilt X", { unit: "°" })}
              {slider("rotateY", "Tilt Y", { unit: "°" })}
              {slider("skewX", "Skew X", { unit: "°" })}
              {slider("skewY", "Skew Y", { unit: "°" })}
            </div>
          </Section>

          <Section title="Effects" onReset={canReset("effects") ? () => reset("effects") : undefined}>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
              {slider("shadow", "Shadow")}
              {slider("opacity", "Opacity", { step: 0.01, scale: 100, unit: "%" })}
              {slider("blur", "Blur", { step: 0.5 })}
              {slider("hue", "Hue shift", { unit: "°" })}
              {slider("brightness", "Brightness", { unit: "%" })}
              {slider("contrast", "Contrast", { unit: "%" })}
              {slider("saturate", "Saturate", { unit: "%" })}
            </div>
            {props.shadow > 0 && <ColorRow label="Shadow colour" value={props.shadowColor} swatches={SWATCHES} onChange={(v) => set("shadowColor", v)} />}
          </Section>

          <Section title="Fill" onReset={canReset("fill") ? () => reset("fill") : undefined}>
            <Chips<Fill>
              label="Type"
              fill
              value={props.fill}
              onChange={(v) => set("fill", v)}
              options={[
                { value: "solid", label: "Solid" },
                { value: "linear", label: "Linear" },
                { value: "radial", label: "Radial" },
              ]}
            />
            {props.fill === "linear" && slider("angle", "Angle", { unit: "°" })}
            <ColorRow label={props.fill === "solid" ? "Colour" : "From"} value={props.c1} swatches={SWATCHES} onChange={(v) => set("c1", v)} />
            {props.fill !== "solid" && <ColorRow label="To" value={props.c2} swatches={SWATCHES} onChange={(v) => set("c2", v)} />}
          </Section>

          <Section title="Timing">
            <Chips
              label="Curve"
              fill
              value={timing.kind}
              onChange={(kind) => setTiming({ kind })}
              options={[
                { value: "bezier", label: "Bezier" },
                { value: "spring", label: "Spring" },
              ]}
            />
            {timing.kind === "bezier" ? (
              <>
                <BezierEditor value={timing.bezier} onChange={(bezier) => setTiming({ bezier }, "bezier")} />
                <div className="mk-chips">
                  {EASINGS.map((e) => {
                    const active = e.value.join() === timing.bezier.join();
                    return (
                      <button key={e.name} type="button" className="mk-chip" data-active={active} aria-pressed={active} onClick={() => setTiming({ bezier: e.value })}>
                        {e.name}
                      </button>
                    );
                  })}
                </div>
                <Range label="Duration" value={timing.duration} min={50} max={3000} step={10} unit="ms" onChange={(v) => setTiming({ duration: v }, "duration")} />
              </>
            ) : (
              <>
                <SpringCurve value={timing.spring} />
                <div className="mk-chips">
                  {SPRINGS.map((s) => {
                    const active = JSON.stringify(s.value) === JSON.stringify(timing.spring);
                    return (
                      <button key={s.name} type="button" className="mk-chip" data-active={active} aria-pressed={active} onClick={() => setTiming({ spring: s.value })}>
                        {s.name}
                      </button>
                    );
                  })}
                </div>
                <Range label="Stiffness" value={timing.spring.stiffness} min={20} max={800} step={5} unit="" onChange={(v) => setTiming({ spring: { ...timing.spring, stiffness: v } }, "stiffness")} />
                <Range label="Damping" value={timing.spring.damping} min={4} max={80} unit="" onChange={(v) => setTiming({ spring: { ...timing.spring, damping: v } }, "damping")} />
                <Range label="Mass" value={timing.spring.mass} min={0.2} max={5} step={0.1} unit="" onChange={(v) => setTiming({ spring: { ...timing.spring, mass: v } }, "mass")} />
                <p className="m-0 text-[12.5px] leading-relaxed text-mk-muted">
                  Settles in {duration}ms. CSS gets a linear() curve that matches the spring; Motion gets the real spring.
                </p>
              </>
            )}
            <Range label="Enter delay" value={timing.delay} min={0} max={2000} step={10} unit="ms" onChange={(v) => setTiming({ delay: v }, "delay")} />
          </Section>
        </aside>
      </div>
    </>
  );
}
