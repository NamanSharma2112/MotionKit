"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  Check,
  Copy,
  Download,
  Film,
  Maximize2,
  Minimize2,
  Pause,
  PenLine,
  Play,
  Save,
  SkipBack,
  Trash2,
  TriangleAlert,
  WandSparkles,
} from "lucide-react";
import { useReducedMotion } from "motion/react";
import Actions, { SharedNotice } from "../compoents/playground/Actions";
import { Chips, ColorRow, Range } from "../compoents/playground/controls";
import { useCopy } from "../compoents/playground/useCopy";
import { usePlayground } from "../compoents/playground/usePlayground";
import SegmentedTabs from "../compoents/ui/SegmentedTabs";
import { downloadBlob, downloadText } from "../lib/playground/download";
import { recordCanvas } from "../lib/playground/record";
import { createPlaygroundStore } from "../lib/playground/store";
import CodeEditor, { type CodeEditorHandle } from "./CodeEditor";
import { controlsFor } from "./controls-cache";
import PresetTile from "./PresetTile";
import {
  bakeDefaults,
  hasWebGL,
  parseControls,
  resolveValues,
  ShaderRenderer,
  type CompileResult,
  type RendererStats,
  type UniformValue,
  type UniformValues,
} from "./engine";
import { componentName, htmlPage, reactComponent } from "./exporters";
import { presets, templates } from "./presets";
import { DEFAULT_DOC, fromShadertoy, isShadertoy, MAX_LIBRARY, parseDoc, randomValues, shadertoyGaps, shareDoc, type Doc, type Quality } from "./shader-lib";
import "./shaders.css";

type CodeTab = "glsl" | "react" | "html";
type ExportSize = "view" | "1080p" | "4k";

const store = createPlaygroundStore<Doc>({
  key: "motionkit:shaders:v1",
  defaults: DEFAULT_DOC,
  parse: parseDoc,
  share: shareDoc,
  migrate: () => {
    const code = localStorage.getItem("mk-shader-draft");
    return code ? { code } : null;
  },
});

const SIZES: Record<ExportSize, { label: string; w?: number; h?: number }> = {
  view: { label: "Canvas" },
  "1080p": { label: "1080p", w: 1920, h: 1080 },
  "4k": { label: "4K", w: 3840, h: 2160 },
};

const noopSubscribe = () => () => {};

function CopyIcon({ done }: { done: boolean }) {
  return (
    <span className="mk-swap" data-state={done ? "b" : "a"}>
      <Copy size={14} className="mk-swap-a" />
      <Check size={14} className="mk-swap-b" />
    </span>
  );
}

export default function ShaderStudio() {
  const reduceMotion = useReducedMotion();
  const supported = useSyncExternalStore(noopSubscribe, hasWebGL, () => true);
  const { state: doc, canUndo, canRedo, fromLink } = usePlayground(store);
  const { mode, speed, code: customCode } = doc;

  /** The last custom code that compiled, kept running while the current text has errors. */
  const [customGood, setCustomGood] = useState<string | null>(null);
  const [status, setStatus] = useState<CompileResult | null>(null);
  const [gpuEpoch, setGpuEpoch] = useState(0);
  const [playOverride, setPlayOverride] = useState<boolean | null>(null);
  const [codeTab, setCodeTab] = useState<CodeTab>("glsl");
  const [exportSize, setExportSize] = useState<ExportSize>("view");
  const [exporting, setExporting] = useState(false);
  const [recording, setRecording] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saveName, setSaveName] = useState("");
  const [fullscreen, setFullscreen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const { state: copyState, copy: copyText } = useCopy();
  const [copiedKind, setCopiedKind] = useState<CodeTab | null>(null);
  const copied = copyState === "copied" ? copiedKind : null;

  const playing = playOverride ?? !reduceMotion;
  const patch = (p: Partial<Doc>, tag: string | null = null) => store.set((d) => ({ ...d, ...p }), tag);

  const stageRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLSpanElement>(null);
  const rendererRef = useRef<ShaderRenderer | null>(null);
  const editorRef = useRef<CodeEditorHandle>(null);
  const typedAt = useRef(0);
  const recorderRef = useRef<{ cancel: () => void } | null>(null);
  const playingRef = useRef(playing);

  const preset = presets.find((p) => p.id === doc.preset) ?? presets[0];
  const showingCustom = mode === "custom" && customGood !== null;
  const source = showingCustom ? customGood : preset.source;
  const controls = useMemo(() => (showingCustom && customGood ? parseControls(customGood) : controlsFor(preset)), [showingCustom, customGood, preset]);
  const overrides = showingCustom ? doc.customValues : doc.values[preset.id];
  const values = useMemo(() => resolveValues(controls, overrides), [controls, overrides]);
  const displayName = showingCustom ? "Custom shader" : preset.name;

  /* ─── Renderer lifecycle ─── */

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    // A fresh canvas per mount: a context lost on unmount can't be reused.
    const canvas = document.createElement("canvas");
    canvas.className = "sh-gl";
    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);
    let r: ShaderRenderer;
    try {
      r = new ShaderRenderer(canvas);
    } catch {
      canvas.remove();
      return;
    }
    r.onStats = ({ fps, width, height }: RendererStats) => {
      const el = statsRef.current;
      if (!el) return;
      const size = `${width}×${height}`;
      el.textContent = fps > 0 ? `${Math.round(fps)} fps · ${size}` : `${playingRef.current ? "Idle" : "Paused"} · ${size}`;
    };
    r.onRestored = () => setGpuEpoch((n) => n + 1);
    rendererRef.current = r;
    return () => {
      recorderRef.current?.cancel();
      rendererRef.current = null;
      r.destroy();
      canvas.remove();
    };
  }, []);

  useEffect(() => {
    rendererRef.current?.setValues(values);
  }, [values]);

  useEffect(() => {
    const r = rendererRef.current;
    if (r && r.currentSource !== source) r.compile(source);
  }, [source]);

  useEffect(() => {
    playingRef.current = playing;
    rendererRef.current?.setPlaying(playing);
  }, [playing]);

  useEffect(() => {
    rendererRef.current?.setSpeed(speed);
  }, [speed]);

  useEffect(() => {
    rendererRef.current?.setMaxDpr(Number(doc.quality));
  }, [doc.quality]);

  /* ─── Fullscreen ─── */

  useEffect(() => {
    const onChange = () => setFullscreen(!!document.fullscreenElement && document.fullscreenElement === stageRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setExpanded(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [expanded]);

  const toggleFullscreen = () => {
    const el = stageRef.current;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    if (expanded) {
      setExpanded(false);
      return;
    }
    if (el && document.fullscreenEnabled && el.requestFullscreen) {
      el.requestFullscreen().catch(() => setExpanded(true));
    } else {
      setExpanded(true);
    }
  };

  /* ─── Custom GLSL ─── */

  // Compile a moment after the last keystroke, or straight away for anything
  // else (a template, undo, a shared link). Leaving custom mode cancels it.
  useEffect(() => {
    if (mode !== "custom") return;
    const wait = performance.now() - typedAt.current < 400 ? 350 : 0;
    const timer = setTimeout(() => {
      const r = rendererRef.current;
      if (!r) return;
      const res = r.compile(customCode);
      setStatus(res);
      if (res.ok) setCustomGood(customCode);
    }, wait);
    return () => clearTimeout(timer);
  }, [mode, customCode, gpuEpoch]);

  const onCodeChange = (code: string) => {
    typedAt.current = performance.now();
    patch({ code }, "code");
  };

  const compileNow = () => {
    const res = rendererRef.current?.compile(customCode);
    if (!res) return;
    setStatus(res);
    if (res.ok) setCustomGood(customCode);
  };

  const openCode = (code: string) => {
    typedAt.current = 0;
    setCodeTab("glsl");
    patch({ mode: "custom", code, customValues: {} });
  };

  const switchMode = (m: Doc["mode"]) => {
    if (m === "custom") setCodeTab("glsl");
    patch({ mode: m });
  };

  const editPresetCopy = () => openCode(bakeDefaults(preset.source, controls, values));

  const saveShader = () => {
    const name = saveName.trim() || `Shader ${doc.library.length + 1}`;
    const code = bakeDefaults(customCode, parseControls(customCode), resolveValues(parseControls(customCode), doc.customValues));
    // Saving under a name that exists updates that shader.
    const existing = doc.library.find((s) => s.name === name);
    patch({
      library: existing
        ? doc.library.map((s) => (s === existing ? { ...s, code } : s))
        : [{ id: crypto.randomUUID(), name, code }, ...doc.library],
    });
    setSaveName("");
  };

  /* ─── Controls ─── */

  const setOverrides = (next: (prev: UniformValues) => UniformValues, tag: string | null = null) =>
    store.set(
      (d) =>
        showingCustom
          ? { ...d, customValues: next(d.customValues) }
          : { ...d, values: { ...d.values, [preset.id]: next(d.values[preset.id] ?? {}) } },
      tag,
    );
  const setValue = (name: string, v: UniformValue) => setOverrides((prev) => ({ ...prev, [name]: v }), name);

  const resetControls = () =>
    store.set((d) => {
      const rest = { ...d.values };
      delete rest[preset.id];
      return showingCustom ? { ...d, speed: 1, customValues: {} } : { ...d, speed: 1, values: rest };
    });

  /* ─── Export ─── */

  const glslOut = useMemo(() => bakeDefaults(source, controls, values), [source, controls, values]);
  const exportOptions = {
    name: showingCustom ? "Custom" : preset.name,
    source: glslOut,
    controls,
    values,
    speed,
    maxDpr: Number(doc.quality),
  };
  const slug = componentName(displayName).replace(/Shader$/, "").replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase() || "shader";
  const outputs: Record<CodeTab, { label: string; file: string; build: () => string }> = {
    glsl: { label: "GLSL", file: `${slug}.frag`, build: () => (mode === "custom" ? customCode : glslOut) },
    react: { label: "React", file: `${componentName(exportOptions.name)}.tsx`, build: () => reactComponent(exportOptions) },
    html: { label: "HTML", file: `${slug}.html`, build: () => htmlPage(exportOptions) },
  };
  const copyOutput = async (kind: CodeTab) => {
    setCopiedKind(kind);
    if (!(await copyText(outputs[kind].build()))) setNotice("The browser blocked clipboard access. Use the download button instead.");
  };

  const downloadPng = async (size: ExportSize = exportSize) => {
    const r = rendererRef.current;
    if (!r || exporting) return;
    setExporting(true);
    setNotice(null);
    const { w, h } = SIZES[size];
    try {
      const blob = await r.capture(w, h);
      if (blob) downloadBlob(blob, `${slug}${w ? `-${w}x${h}` : ""}.png`);
      else setNotice("The browser couldn’t encode that image. Try a smaller size.");
    } finally {
      setExporting(false);
    }
  };

  const recordClip = async () => {
    const r = rendererRef.current;
    if (!r || recording !== null) return;
    setNotice(null);
    setPlayOverride(true);
    r.setPlaying(true);
    r.setKeepAlive(true);
    const rec = recordCanvas(r.canvas, doc.clip, setRecording);
    if (!rec) {
      r.setKeepAlive(false);
      setNotice("Recording isn’t supported in this browser. Download a PNG instead.");
      return;
    }
    recorderRef.current = rec;
    setRecording(0);
    const clip = await rec.done;
    recorderRef.current = null;
    if (!clip) return;
    r.setKeepAlive(false);
    setRecording(null);
    downloadBlob(clip.blob, `${slug}.${clip.ext}`);
  };

  /* ─── Render ─── */

  const errors = useMemo(() => (status && !status.ok ? status.errors : []), [status]);
  const errorLines = useMemo(
    () => errors.map((e) => e.line).filter((l): l is number => l !== null),
    [errors],
  );
  const isFull = fullscreen || expanded;
  const animateThumbs = !reduceMotion;

  const shadertoy = mode === "custom" && isShadertoy(customCode);
  const gaps = shadertoy ? shadertoyGaps(customCode) : [];

  return (
    <>
      <div className="mk-page-head-row mb-8 mt-0!">
        <SegmentedTabs
          label="Mode"
          items={[
            { value: "presets", label: "Presets" },
            { value: "custom", label: "Custom GLSL" },
          ]}
          value={mode}
          onChange={switchMode}
        />
      </div>

      <SharedNotice show={fromLink} onUndo={store.undo} onDismiss={store.dismissLink} />

      <div className="mk-workspace sh-workspace" data-mode={mode}>
        <div className="mk-stack-col sh-main">
          <div className="mk-toolbar" role="toolbar" aria-label="Playback and history">
            <button type="button" className="mk-tool" onClick={() => setPlayOverride(!playing)} aria-label={playing ? "Pause" : "Play"}>
              {playing ? <Pause size={15} /> : <Play size={15} />}
              <span className="max-sm:hidden">{playing ? "Pause" : "Play"}</span>
            </button>
            <button type="button" className="mk-tool" onClick={() => rendererRef.current?.restart()} aria-label="Restart from zero">
              <SkipBack size={15} />
              <span className="max-sm:hidden">Restart</span>
            </button>
            <Actions
              canUndo={canUndo}
              canRedo={canRedo}
              onUndo={store.undo}
              onRedo={store.redo}
              onReset={resetControls}
              onRandomize={controls.length ? () => setOverrides(() => randomValues(controls)) : undefined}
              shareUrl={store.shareUrl}
            />
          </div>
          {/* Stage */}
          <div className="sh-stage-wrap">
            <div
              ref={stageRef}
              className="mk-canvas sh-stage"
              data-expanded={expanded}
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                rendererRef.current?.setPointer(
                  (e.clientX - rect.left) / rect.width,
                  1 - (e.clientY - rect.top) / rect.height,
                );
              }}
              onPointerLeave={() => rendererRef.current?.setPointer(null)}
            >
              <div ref={hostRef} className="sh-host" />
              {!supported && (
                <div className="sh-fallback">
                  WebGL isn’t available in this browser, so shaders can’t run here. You can still browse and copy the code.
                </div>
              )}
              <div className="sh-overlay sh-overlay-top">
                <span className="mk-badge">{displayName}</span>
                <span className="mk-badge" ref={statsRef} aria-live="off">
                  …
                </span>
              </div>
              <div className="sh-overlay sh-overlay-bottom">
                <span className="mk-badge" hidden={recording === null}>
                  <Film size={12} className="text-[#e5484d]" />
                  {((recording ?? 0) * doc.clip).toFixed(1)}s / {doc.clip}s
                </span>
                <div className="sh-btns ml-auto">
                  <button
                    type="button"
                    className="mk-icon-btn"
                    aria-label="Download PNG of this frame"
                    title="Download PNG"
                    onClick={() => downloadPng("view")}
                  >
                    <Download size={14} />
                  </button>
                  <button
                    type="button"
                    className="mk-icon-btn"
                    aria-label={isFull ? "Exit full screen" : "Full screen"}
                    title={isFull ? "Exit full screen" : "Full screen"}
                    onClick={toggleFullscreen}
                  >
                    {isFull ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Code */}
          <section className="mk-panel sh-code-panel">
            <div className="mk-panel-head sh-code-head">
              <SegmentedTabs
                label="Code view"
                size="sm"
                items={[
                  { value: "glsl", label: mode === "custom" ? "Editor" : "GLSL" },
                  { value: "react", label: "React" },
                  { value: "html", label: "HTML" },
                ]}
                value={codeTab}
                onChange={setCodeTab}
              />
              <div className="flex items-center gap-2">
                {mode === "presets" && codeTab === "glsl" && (
                  <button type="button" className="mk-btn mk-btn-ghost mk-btn-sm" onClick={editPresetCopy}>
                    <PenLine size={14} />
                    <span className="hidden sm:inline">Edit a copy</span>
                    <span className="sm:hidden">Edit</span>
                  </button>
                )}
                <button
                  type="button"
                  className="mk-icon-btn"
                  aria-label={`Download ${outputs[codeTab].file}`}
                  title={`Download ${outputs[codeTab].file}`}
                  onClick={() => downloadText(outputs[codeTab].build(), outputs[codeTab].file, codeTab === "html" ? "text/html" : "text/plain")}
                >
                  <Download size={14} />
                </button>
                <button type="button" className="mk-btn mk-btn-ghost mk-btn-sm" onClick={() => copyOutput(codeTab)}>
                  <CopyIcon done={copied === codeTab} />
                  {copied === codeTab ? "Copied" : "Copy"}
                </button>
              </div>
            </div>

            {codeTab !== "glsl" ? (
              <pre tabIndex={0} className="mk-code sh-pre">
                <code>{outputs[codeTab].build()}</code>
              </pre>
            ) : mode === "custom" ? (
              <>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="sh-status" role="status">
                    <span className="sh-dot" data-error={errors.length > 0} />
                    {status === null
                      ? "Compiling…"
                      : status.ok
                        ? `Compiled in ${Math.max(1, Math.round(status.ms))} ms`
                        : `${errors.length} ${errors.length === 1 ? "error" : "errors"} · ${
                            customGood ? "last working shader still running" : "showing the preset until it compiles"
                          }`}
                  </span>
                  <span className="text-[12px] text-mk-faint">Auto-compiles as you type · ⌘S to compile now</span>
                </div>
                {shadertoy && (
                  <div className="mk-tip mb-3">
                    <WandSparkles size={15} className="mt-px shrink-0 text-mk-accent" />
                    <span className="flex-1">
                      This looks like a Shadertoy shader.{" "}
                      {gaps.length > 0 && <>It uses {gaps.join(", ")}, which this playground doesn’t provide, so it may not compile. </>}
                    </span>
                    <button type="button" className="mk-btn mk-btn-primary mk-btn-sm" onClick={() => openCode(fromShadertoy(customCode))}>
                      Convert
                    </button>
                  </div>
                )}
                <CodeEditor
                  ref={editorRef}
                  value={customCode}
                  onChange={onCodeChange}
                  onSubmit={compileNow}
                  errorLines={errorLines}
                />
                {errors.length > 0 && (
                  <div className="sh-errors">
                    {errors.slice(0, 6).map((e, i) => (
                      <button
                        key={`${e.line}-${i}`}
                        type="button"
                        className="sh-error"
                        onClick={() => e.line && editorRef.current?.focusLine(e.line)}
                      >
                        {e.line !== null && <span className="sh-error-line">Line {e.line}</span>}
                        <span>{e.message}</span>
                      </button>
                    ))}
                  </div>
                )}
                <p className="sh-help" id="sh-editor-help">
                  Built-ins: <code>u_time</code>, <code>u_resolution</code>, <code>u_mouse</code> (0–1). Add{" "}
                  <code>{"// @range 0 1 0.5"}</code> after a <code>float</code> uniform or <code>{"// @color #ff6b4a"}</code>{" "}
                  after a <code>vec3</code> to get a control. <code>#version 300 es</code> works too, and so does pasting a Shadertoy “Image” tab. Tab indents; press
                  Esc then Tab to leave the editor.
                </p>
              </>
            ) : (
              <pre tabIndex={0} className="mk-code sh-pre">
                <code>{glslOut}</code>
              </pre>
            )}
          </section>
        </div>

        {/* Side panel */}
        <aside className="mk-stack-col sh-side">
          {mode === "presets" ? (
            <section className="mk-panel">
              <div className="mk-panel-head">
                <h2 className="mk-panel-title">Presets</h2>
                <span className="text-[12px] text-mk-faint">{presets.length} shaders</span>
              </div>
              <div className="sh-presets-scroll">
                <div className="sh-presets">
                  {presets.map((p) => (
                    <PresetTile
                      key={p.id}
                      preset={p}
                      active={p.id === preset.id}
                      overrides={doc.values[p.id]}
                      animate={animateThumbs}
                      onSelect={() => patch({ preset: p.id })}
                    />
                  ))}
                </div>
              </div>
            </section>
          ) : (
            <>
            <section className="mk-panel">
              <h2 className="mk-panel-title mb-3">My shaders</h2>
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  saveShader();
                }}
              >
                <input
                  type="text"
                  className="mk-input min-w-0 flex-1"
                  placeholder="Name this shader"
                  aria-label="Shader name"
                  maxLength={60}
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                />
                <button type="submit" className="mk-btn mk-btn-ghost mk-btn-sm" disabled={doc.library.length >= MAX_LIBRARY && !doc.library.some((s) => s.name === saveName.trim())}>
                  <Save size={14} />
                  Save
                </button>
              </form>
              {doc.library.length ? (
                <ul className="m-0 mt-3 flex max-h-56 list-none flex-col gap-1 overflow-y-auto p-0">
                  {doc.library.map((s) => (
                    <li key={s.id} className="flex items-center gap-1">
                      <button type="button" className="mk-chip min-w-0 flex-1 justify-start" data-active={s.code === customCode} onClick={() => openCode(s.code)}>
                        <span className="truncate">{s.name}</span>
                      </button>
                      <button
                        type="button"
                        className="mk-tool"
                        aria-label={`Delete ${s.name}`}
                        title="Delete (undo brings it back)"
                        onClick={() => patch({ library: doc.library.filter((x) => x.id !== s.id) })}
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mb-0 mt-3 text-[12.5px] leading-relaxed text-mk-muted">Saved shaders stay in this browser.</p>
              )}
            </section>
            <section className="mk-panel">
              <h2 className="mk-panel-title mb-3">Starter templates</h2>
              <div className="flex flex-col gap-2">
                {templates.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className="mk-option sh-template"
                    data-active={customCode === t.source}
                    onClick={() => openCode(t.source)}
                  >
                    <span className="mk-option-title">{t.name}</span>
                    <span className="mk-option-desc">{t.description}</span>
                  </button>
                ))}
              </div>
            </section>
            </>
          )}

          <section className="mk-panel">
            <h2 className="mk-panel-title mb-3">Controls</h2>
            <Range label="Speed" value={speed} unit="×" min={0} max={3} step={0.05} onChange={(v) => patch({ speed: v }, "speed")} />
            <div className="mt-4">
              <p className="mk-section-label">Render quality</p>
              <Chips<Quality>
                label="Render quality"
                value={doc.quality}
                onChange={(quality) => patch({ quality })}
                options={[
                  { value: "0.5", label: "Half" },
                  { value: "1", label: "1×" },
                  { value: "2", label: "Retina" },
                ]}
              />
            </div>
            <div className="sh-divider" />
            {controls.length ? (
              <div className="flex flex-col gap-4">
                {controls.map((c) =>
                  c.kind === "range" ? (
                    <Range
                      key={c.name}
                      label={c.label}
                      unit=""
                      min={c.min}
                      max={c.max}
                      step={c.step}
                      digits={c.step >= 1 ? 0 : c.step >= 0.1 ? 1 : 3}
                      value={values[c.name] as number}
                      onChange={(v) => setValue(c.name, v)}
                    />
                  ) : (
                    <ColorRow key={c.name} label={c.label} swatches={[]} value={values[c.name] as string} onChange={(v) => setValue(c.name, v)} />
                  ),
                )}
              </div>
            ) : (
              <p className="m-0 text-[12.5px] leading-relaxed text-mk-muted">
                No tunable uniforms yet. Add <code className="font-mono text-mk-text">{"// @range 0 1 0.5"}</code> after a
                float uniform to get a slider here.
              </p>
            )}
          </section>

          <section className="mk-panel">
            <div className="mk-panel-head">
              <h2 className="mk-panel-title">Export</h2>
            </div>
            <div className="flex flex-col gap-2">
              <button type="button" className="mk-btn mk-btn-primary w-full justify-center" onClick={() => copyOutput("react")}>
                <CopyIcon done={copied === "react"} />
                {copied === "react" ? "Copied React component" : "Copy React component"}
              </button>
              <button type="button" className="mk-btn mk-btn-ghost w-full justify-center" onClick={() => copyOutput("html")}>
                <CopyIcon done={copied === "html"} />
                {copied === "html" ? "Copied HTML page" : "Copy HTML page"}
              </button>
            </div>
            <div className="sh-divider" />
            <p className="mk-section-label">Image</p>
            <div className="flex items-center gap-2">
              <div className="mk-chips flex-1" role="radiogroup" aria-label="PNG size">
                {(Object.keys(SIZES) as ExportSize[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={exportSize === k}
                    className="mk-chip"
                    data-active={exportSize === k}
                    onClick={() => setExportSize(k)}
                  >
                    {SIZES[k].label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="mk-btn mk-btn-ghost mk-btn-sm"
                onClick={() => downloadPng()}
                disabled={exporting || !supported}
              >
                <Download size={14} />
                PNG
              </button>
            </div>
            <div className="sh-divider" />
            <Range label="Video length" value={doc.clip} unit="s" min={2} max={20} disabled={recording !== null} onChange={(v) => patch({ clip: Math.round(v) }, "clip")} />
            <button type="button" className="mk-btn mk-btn-ghost mk-btn-sm mt-3 w-full justify-center" onClick={recordClip} disabled={recording !== null || !supported}>
              <Film size={14} />
              {recording !== null ? `Recording ${Math.round(recording * 100)}%` : "Record video"}
            </button>
            {notice && (
              <div className="mk-tip mt-3" role="status">
                <TriangleAlert size={15} className="mt-px shrink-0 text-mk-text" />
                <span>{notice}</span>
              </div>
            )}
            <p className="mb-0 mt-3 text-xs leading-relaxed text-mk-muted">
              Code exports size themselves for sharp screens, pause when hidden and hold still for reduced motion.
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
