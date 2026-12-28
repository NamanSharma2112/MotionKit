"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type ReactNode,
} from "react";
import {
  Activity,
  Bomb,
  Camera,
  CameraOff,
  Check,
  CloudRain,
  Code,
  Copy,
  Download,
  Film,
  ImageUp,
  Keyboard,
  LoaderCircle,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  ScanLine,
  Tornado,
  TriangleAlert,
  Waves,
  Zap,
} from "lucide-react";
import { useReducedMotion } from "motion/react";
import Actions, { SharedNotice } from "../compoents/playground/Actions";
import { ColorRow, Range, Toggle } from "../compoents/playground/controls";
import { usePlayground } from "../compoents/playground/usePlayground";
import { canvasToBlob, copyText as copyToClipboard, downloadBlob, downloadText } from "../lib/playground/download";
import { createPlaygroundStore } from "../lib/playground/store";
import { DEFAULT_DOC, parseDoc, toHtml, toReact, toRuns, toSvg, type Base, type Doc } from "./ascii-lib";
import { EXAMPLE_H, EXAMPLE_W, EXAMPLES, type Example, type ExampleId } from "./examples";
import {
  AsciiEngine,
  CHAR_SETS,
  exampleSource,
  imageSource,
  videoSource,
  type AnimationType,
  type AsciiSettings,
  type AsciiSource,
  type CharSetKey,
  type ColorMode,
  type EngineInfo,
} from "./engine";

/* ─── Options ─── */

const STYLES: { key: AnimationType; label: string; desc: string; Icon: typeof Waves }[] = [
  { key: "wave", label: "Wave", desc: "Rows ripple and shimmer", Icon: Waves },
  { key: "typewriter", label: "Typewriter", desc: "Types itself out", Icon: Keyboard },
  { key: "rain", label: "Matrix rain", desc: "Glowing trails fall", Icon: CloudRain },
  { key: "pulse", label: "Pulse", desc: "Breathing scale", Icon: Activity },
  { key: "cascade", label: "Cascade", desc: "Diagonal reveal", Icon: ScanLine },
  { key: "glitch", label: "Glitch", desc: "Scrambles and tears", Icon: Zap },
  { key: "spiral", label: "Spiral", desc: "Swirls in from centre", Icon: Tornado },
  { key: "explode", label: "Explode", desc: "Scatters and reforms", Icon: Bomb },
];

const CHARSET_LABELS: Record<CharSetKey, string> = {
  standard: "Standard",
  detailed: "Detailed",
  blocks: "Blocks",
  minimal: "Minimal",
  binary: "Binary",
  dots: "Dots",
  braille: "Braille",
};

const COLOR_LABELS: { value: ColorMode; label: string }[] = [
  { value: "mono", label: "Mono" },
  { value: "original", label: "Original" },
  { value: "gradient", label: "Gradient" },
  { value: "tint", label: "Tint" },
];

const TINTS = ["#3dff9a", "#4d8dff", "#ff6fb1", "#ffb547", "#c9a7ff"];
const BACKGROUNDS = ["#0a0a0f", "#101626", "#04130b", "#f5f1e8", "#ffffff"];

const store = createPlaygroundStore<Doc>({ key: "motionkit:ascii:v1", defaults: DEFAULT_DOC, parse: parseDoc });

/** Anything other than the saved example; null shows the example. */
type OwnSource = { kind: "image"; name: string } | { kind: "video"; name: string } | { kind: "camera" };
type Notice = { text: string } | null;
type ExportKey = "text" | "png" | "clip" | "react" | "html" | "svg";

function ExportButton({
  onClick,
  done,
  icon,
  children,
  disabled,
}: {
  onClick: () => void;
  done: boolean;
  icon: ReactNode;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button type="button" className="mk-btn mk-btn-ghost mk-btn-sm justify-start" onClick={onClick} disabled={disabled}>
      <span className="mk-swap" data-state={done ? "b" : "a"}>
        <span className="mk-swap-a grid place-items-center">{icon}</span>
        <Check size={14} className="mk-swap-b" />
      </span>
      {children}
    </button>
  );
}

/* Example tile: a still of the example's source art. */
function ExampleTile({ example, active, onSelect }: { example: Example; active: boolean; onSelect: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.width = EXAMPLE_W;
    canvas.height = EXAMPLE_H;
    example.paint(ctx, EXAMPLE_W, EXAMPLE_H, 1.2);
  }, [example]);

  return (
    <button type="button" className="mk-option" data-active={active} onClick={onSelect} aria-pressed={active}>
      <canvas ref={canvasRef} aria-hidden className="block aspect-video w-full rounded-[9px] bg-black" />
      <span className="mk-option-title">{example.title}</span>
    </button>
  );
}

/* Drag-and-drop helper shared by the stage and the side-panel dropzone. */
function useFileDrop(onFile: (file: File) => void) {
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0);
  const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer.types).includes("Files");
  const handlers = {
    onDragEnter: (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth.current++;
      setDragging(true);
    },
    onDragOver: (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
    },
    onDragLeave: () => {
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setDragging(false);
    },
    onDrop: (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth.current = 0;
      setDragging(false);
      const file = Array.from(e.dataTransfer.files).find(isMedia) ?? e.dataTransfer.files[0];
      if (file) onFile(file);
    },
  };
  return { dragging, handlers };
}

const isMedia = (f: File) => f.type.startsWith("image/") || f.type.startsWith("video/");

export default function AsciiAnimator() {
  const reduceMotion = useReducedMotion();
  const { state: doc, canUndo, canRedo, fromLink } = usePlayground(store);
  const { base } = doc;
  // null = automatic: plays unless the visitor prefers reduced motion
  const [playIntent, setPlayIntent] = useState<boolean | null>(null);
  const [stageWidth, setStageWidth] = useState(0);
  const [own, setOwn] = useState<OwnSource | null>(null);
  const [info, setInfo] = useState<EngineInfo>({ cols: 0, rows: 0, cellH: 0 });
  const [camera, setCamera] = useState<"off" | "starting" | "on">("off");
  const [notice, setNotice] = useState<Notice>(null);
  const [done, setDone] = useState<ExportKey | null>(null);
  const [recording, setRecording] = useState<number | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  const playing = playIntent ?? !reduceMotion;
  const autoCols = stageWidth > 0 && stageWidth < 560 ? 84 : 120;
  const cols = doc.cols ?? autoCols;
  const settings = useMemo<AsciiSettings>(() => ({ ...base, playing, cols }), [base, playing, cols]);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<AsciiEngine | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  /** Bumped whenever the source changes or the page unmounts, so late results are dropped. */
  const request = useRef(0);
  const recorderRef = useRef<{ cancel: () => void } | null>(null);
  const doneTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const settingsRef = useRef(settings);

  const update = (patch: Partial<Base>) => store.set((d) => ({ ...d, base: { ...d.base, ...patch } }), Object.keys(patch).join());

  /* Engine lifecycle */
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const engine = new AsciiEngine(canvas, settingsRef.current);
    engine.onInfo = setInfo;
    engineRef.current = engine;

    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      engine.resize(width, height);
      setStageWidth(width);
    });
    ro.observe(stage);

    const io = new IntersectionObserver(([entry]) => engine.setOnscreen(entry.isIntersecting));
    io.observe(stage);

    const onVis = () => engine.setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    const onFs = () => setFullscreen(document.fullscreenElement === stage);
    document.addEventListener("fullscreenchange", onFs);

    return () => {
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      document.removeEventListener("fullscreenchange", onFs);
      // eslint-disable-next-line react-hooks/exhaustive-deps -- a counter, not a node
      request.current++;
      recorderRef.current?.cancel();
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  /* The saved example drives the stage until the visitor brings their own source. */
  const exampleId = own ? null : doc.example;
  useEffect(() => {
    const example = EXAMPLES.find((e) => e.id === exampleId);
    if (example) engineRef.current?.setSource(exampleSource(example));
  }, [exampleId]);

  useEffect(() => {
    settingsRef.current = settings;
    engineRef.current?.setSettings(settings);
  }, [settings]);

  useEffect(() => () => clearTimeout(doneTimer.current), []);

  const flash = (key: ExportKey) => {
    setDone(key);
    clearTimeout(doneTimer.current);
    doneTimer.current = setTimeout(() => setDone(null), 1600);
  };

  /* Sources */
  const showOwn = useCallback((src: AsciiSource, state: OwnSource) => {
    request.current++;
    engineRef.current?.setSource(src);
    setOwn(state);
    setCamera(state.kind === "camera" ? "on" : "off");
    setNotice(null);
  }, []);

  const selectExample = (id: ExampleId) => {
    request.current++;
    setOwn(null);
    setCamera("off");
    setNotice(null);
    store.set((d) => ({ ...d, example: id }));
  };

  const loadFile = useCallback(
    async (file: File) => {
      if (!isMedia(file)) {
        setNotice({ text: `“${file.name}” isn’t an image or a video. Try a PNG, JPG, WebP, GIF, MP4 or WebM.` });
        return;
      }
      const id = ++request.current;
      const url = URL.createObjectURL(file);
      if (file.type.startsWith("video/")) {
        const video = document.createElement("video");
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.src = url;
        const dispose = () => {
          video.pause();
          video.removeAttribute("src");
          URL.revokeObjectURL(url);
        };
        try {
          await video.play();
          if (request.current !== id) return dispose();
          showOwn({ ...videoSource(video, false), dispose }, { kind: "video", name: file.name });
        } catch {
          dispose();
          if (request.current === id) setNotice({ text: "This browser can’t play that video. Try an MP4 (H.264) or WebM file." });
        }
        return;
      }
      const img = new Image();
      img.onload = () => {
        if (request.current === id) showOwn(imageSource(img), { kind: "image", name: file.name || "Pasted image" });
        URL.revokeObjectURL(url);
      };
      img.onerror = () => {
        if (request.current === id) setNotice({ text: "That image couldn’t be read. Try another file." });
        URL.revokeObjectURL(url);
      };
      img.src = url;
    },
    [showOwn],
  );

  // Paste an image from the clipboard anywhere on the page.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith("image/"));
      if (!file) return;
      e.preventDefault();
      loadFile(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [loadFile]);

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setNotice({ text: "Camera isn’t available here. It needs a secure (HTTPS) page and a browser with camera support." });
      return;
    }
    const id = ++request.current;
    setCamera("starting");
    setNotice(null);
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
        audio: false,
      });
      const live = stream;
      const dispose = () => live.getTracks().forEach((t) => t.stop());
      const video = document.createElement("video");
      video.muted = true;
      video.playsInline = true;
      video.srcObject = live;
      await video.play();
      // The visitor left or picked something else while the prompt was open.
      if (request.current !== id) return dispose();
      showOwn({ ...videoSource(video), dispose }, { kind: "camera" });
      setPlayIntent(true);
    } catch (err) {
      stream?.getTracks().forEach((t) => t.stop());
      if (request.current !== id) return;
      setCamera("off");
      const name = (err as DOMException)?.name;
      setNotice({
        text:
          name === "NotAllowedError" || name === "SecurityError"
            ? "Camera access was blocked. Allow it from your browser’s address bar, then try again."
            : name === "NotFoundError" || name === "OverconstrainedError"
              ? "No camera was found on this device."
              : name === "NotReadableError"
                ? "Your camera is busy in another app. Close it and try again."
                : "The camera couldn’t start. Try again, or use an image instead.",
      });
    }
  };

  const stopCamera = () => selectExample(doc.example);

  const stageDrop = useFileDrop(loadFile);
  const zoneDrop = useFileDrop(loadFile);

  /* Playback */
  const togglePlay = () => setPlayIntent(!playing);
  const replay = () => {
    engineRef.current?.replay();
    setPlayIntent(true);
  };
  const chooseStyle = (style: AnimationType) => {
    update({ style });
    engineRef.current?.replay();
    setPlayIntent(true);
  };
  const toggleFullscreen = () => {
    const stage = stageRef.current;
    if (!stage) return;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else stage.requestFullscreen?.().catch(() => {});
  };

  /* Export */
  const rowsOf = (engine: AsciiEngine) => {
    const { chars, colors, cols: width } = engine.cells();
    return toRuns(chars, colors, width);
  };
  const copyAs = async (key: ExportKey, build: (engine: AsciiEngine) => string) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (await copyToClipboard(build(engine))) flash(key);
    else setNotice({ text: "The browser blocked clipboard access. Allow it for this site, or use one of the downloads." });
  };
  const copyText = () => copyAs("text", (e) => e.toText());
  const copyReact = () => copyAs("react", (e) => toReact(rowsOf(e), base.background));
  const copyHtml = () => copyAs("html", (e) => toHtml(rowsOf(e), base.background));
  const saveSvg = () => {
    const engine = engineRef.current;
    if (!engine) return;
    downloadText(toSvg(rowsOf(engine), base.background, cols), "motionkit-ascii.svg", "image/svg+xml");
    flash("svg");
  };

  const downloadPng = async () => {
    if (!canvasRef.current) return;
    try {
      downloadBlob(await canvasToBlob(canvasRef.current), "motionkit-ascii.png");
      flash("png");
    } catch {
      setNotice({ text: "The browser couldn’t encode the image. Try again with fewer columns." });
    }
  };

  const recordClip = () => {
    const canvas = canvasRef.current;
    const engine = engineRef.current;
    if (!canvas || !engine || recording !== null) return;
    if (typeof MediaRecorder === "undefined" || !("captureStream" in canvas)) {
      setNotice({ text: "Recording isn’t supported in this browser. Download a PNG instead." });
      return;
    }
    const mime = ["video/mp4;codecs=avc1", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((m) =>
      MediaRecorder.isTypeSupported(m),
    );
    let recorder: MediaRecorder;
    try {
      const stream = canvas.captureStream(60);
      recorder = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 8_000_000 } : undefined);
    } catch {
      setNotice({ text: "Recording isn’t supported in this browser." });
      return;
    }
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    let cancelled = false;
    const seconds = doc.clip;
    recorder.onstop = () => {
      clearInterval(timer);
      clearTimeout(stopAt);
      recorderRef.current = null;
      if (cancelled) return;
      engine.setKeepAlive(false);
      setRecording(null);
      const type = recorder.mimeType || mime || "video/webm";
      downloadBlob(new Blob(chunks, { type }), `motionkit-ascii.${type.includes("mp4") ? "mp4" : "webm"}`);
      flash("clip");
    };
    engine.setKeepAlive(true);
    engine.replay();
    setPlayIntent(true);
    const started = performance.now();
    setRecording(0);
    const timer = setInterval(() => setRecording(Math.min(1, (performance.now() - started) / (seconds * 1000))), 100);
    recorder.start();
    const stop = () => {
      if (recorder.state !== "inactive") recorder.stop();
    };
    const stopAt = setTimeout(stop, seconds * 1000);
    recorderRef.current = {
      cancel: () => {
        cancelled = true;
        stop();
      },
    };
  };

  /* Labels */
  const sourceLabel = !own ? (EXAMPLES.find((e) => e.id === doc.example)?.title ?? "Example") : own.kind === "camera" ? "Camera" : own.name;

  return (
    <>
      <SharedNotice show={fromLink} onUndo={store.undo} onDismiss={store.dismissLink} />
      <div className="mk-workspace">
        {/* ── Main column ── */}
        <div className="mk-stack-col">
          <div
            ref={stageRef}
            tabIndex={0}
            role="img"
            aria-label={`ASCII animation of ${sourceLabel}. Space to play or pause, R to replay.`}
            className="relative aspect-[16/10] select-none overflow-hidden rounded-[20px] border border-mk-border shadow-mk-md outline-none focus-visible:ring-2 focus-visible:ring-mk-accent max-sm:aspect-[4/3] [&:fullscreen]:aspect-auto [&:fullscreen]:rounded-none [&:fullscreen]:border-0"
            style={{ background: base.background }}
            onKeyDown={(e) => {
              if (e.key === " ") {
                e.preventDefault();
                togglePlay();
              } else if (e.key === "r" || e.key === "R") {
                replay();
              }
            }}
            {...stageDrop.handlers}
          >
            <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />

            <div className="pointer-events-none absolute left-3 right-3 top-3 flex items-start justify-between gap-2">
              <span className="mk-badge max-w-[60%] truncate">
                <span className="truncate">{sourceLabel}</span>
                {info.cols > 0 && <span className="text-mk-faint">{info.cols}×{info.rows}</span>}
              </span>
              {recording !== null ? (
                <span className="mk-badge">
                  <Film size={12} className="text-[#e5484d]" />
                  {(recording * doc.clip).toFixed(1)}s / {doc.clip}s
                </span>
              ) : camera === "on" ? (
                <span className="mk-badge">
                  <Camera size={12} />
                  Live
                </span>
              ) : !playing ? (
                <span className="mk-badge">
                  <Pause size={12} />
                  Paused
                </span>
              ) : null}
            </div>

            {/* Drag-over state */}
            <div
              aria-hidden={!stageDrop.dragging}
              data-on={stageDrop.dragging}
              className="pointer-events-none absolute inset-3 grid place-items-center rounded-[14px] border-2 border-dashed border-mk-accent bg-mk-bg/80 opacity-0 backdrop-blur-sm transition-opacity duration-150 data-[on=true]:opacity-100"
            >
              <div className="flex flex-col items-center gap-2 text-center">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-mk-accent-soft text-mk-accent">
                  <ImageUp size={20} />
                </span>
                <p className="text-sm font-medium text-mk-text">Drop to convert</p>
                <p className="text-xs text-mk-muted">Image or video</p>
              </div>
            </div>
          </div>

          {/* Transport */}
          <div className="mk-toolbar" role="toolbar" aria-label="Playback">
            <button type="button" className="mk-tool" onClick={togglePlay} aria-label={playing ? "Pause" : "Play"}>
              {playing ? <Pause size={15} /> : <Play size={15} />}
              <span className="max-[380px]:hidden">{playing ? "Pause" : "Play"}</span>
            </button>
            <button type="button" className="mk-tool" onClick={replay} aria-label="Replay">
              <RotateCcw size={15} />
              <span className="max-[380px]:hidden">Replay</span>
            </button>
            <span className="mk-toolbar-sep" />
            <button type="button" className="mk-tool" onClick={() => fileRef.current?.click()} aria-label="Upload an image or video">
              <ImageUp size={15} />
              <span className="max-sm:hidden">Upload</span>
            </button>
            <button
              type="button"
              className="mk-tool"
              data-active={camera === "on"}
              onClick={camera === "on" ? stopCamera : startCamera}
              disabled={camera === "starting"}
              aria-label={camera === "on" ? "Stop camera" : "Use camera"}
            >
              {camera === "starting" ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : camera === "on" ? (
                <CameraOff size={15} />
              ) : (
                <Camera size={15} />
              )}
              <span className="max-sm:hidden">{camera === "on" ? "Stop camera" : "Camera"}</span>
            </button>
            <button
              type="button"
              className="mk-tool"
              onClick={toggleFullscreen}
              aria-label={fullscreen ? "Exit full screen" : "Full screen"}
            >
              {fullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </button>
            <Actions
              canUndo={canUndo}
              canRedo={canRedo}
              onUndo={store.undo}
              onRedo={store.redo}
              onReset={() => {
                selectExample(DEFAULT_DOC.example);
                store.set(DEFAULT_DOC);
              }}
              shareUrl={store.shareUrl}
            />
          </div>

          {/* Animation styles */}
          <section className="mk-panel">
            <div className="mk-panel-head">
              <h2 className="mk-panel-title">Animation style</h2>
              <span className="text-xs text-mk-muted">{STYLES.find((s) => s.key === base.style)?.label}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STYLES.map(({ key, label, desc, Icon }) => {
                const active = base.style === key;
                return (
                  <button
                    key={key}
                    type="button"
                    className="mk-option"
                    data-active={active}
                    aria-pressed={active}
                    onClick={() => chooseStyle(key)}
                  >
                    <span
                      className={`grid h-12 place-items-center rounded-[9px] transition-colors duration-150 ${
                        active ? "bg-mk-accent-soft text-mk-accent" : "bg-mk-surface-2 text-mk-muted"
                      }`}
                    >
                      <Icon size={18} strokeWidth={1.75} />
                    </span>
                    <span className="mk-option-title">{label}</span>
                    <span className="mk-option-desc">{desc}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* ── Side panel ── */}
        <aside className="mk-stack-col">
          <section className="mk-panel">
            <div className="mk-panel-head">
              <h2 className="mk-panel-title">Source</h2>
              <span className="max-w-[55%] truncate text-xs text-mk-muted">
                {!own ? "Example" : own.kind === "camera" ? "Camera" : own.kind === "video" ? "Your video" : "Your image"}
              </span>
            </div>

            <p className="mk-section-label">Examples</p>
            <div className="grid grid-cols-3 gap-2">
              {EXAMPLES.map((ex) => (
                <ExampleTile
                  key={ex.id}
                  example={ex}
                  active={!own && doc.example === ex.id}
                  onSelect={() => selectExample(ex.id)}
                />
              ))}
            </div>

            {!own && (
              <div className="mt-3">
                <Toggle label="Animate the example itself" checked={base.animateSource} onChange={(v) => update({ animateSource: v })} />
              </div>
            )}

            <div className="mt-5">
              <p className="mk-section-label">Your own</p>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,video/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) loadFile(file);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              className="mk-dropzone w-full"
              data-drag={zoneDrop.dragging}
              onClick={() => fileRef.current?.click()}
              {...zoneDrop.handlers}
            >
              <ImageUp size={18} className="text-mk-text" />
              <span className="font-medium text-mk-text">
                {own && own.kind !== "camera" ? "Replace file" : "Drop an image or video"}
              </span>
              <span className="text-xs">
                {own && own.kind !== "camera" ? <span className="break-all">{own.name}</span> : "Click to browse, or paste an image. Files stay on your device."}
              </span>
            </button>
            <button
              type="button"
              className="mk-btn mk-btn-ghost mk-btn-sm mt-2 w-full justify-center"
              onClick={camera === "on" ? stopCamera : startCamera}
              disabled={camera === "starting"}
            >
              {camera === "starting" ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : camera === "on" ? (
                <CameraOff size={14} />
              ) : (
                <Camera size={14} />
              )}
              {camera === "on" ? "Stop camera" : camera === "starting" ? "Waiting for permission…" : "Use camera"}
            </button>
            {notice && (
              <div className="mk-tip mt-3" role="status">
                <TriangleAlert size={15} className="mt-px shrink-0 text-mk-text" />
                <span>{notice.text}</span>
              </div>
            )}
          </section>

          <section className="mk-panel flex flex-col gap-4">
            <h2 className="mk-panel-title">Conversion</h2>
            <Range label="Columns" value={cols} unit="" min={24} max={200} onChange={(v) => store.set((d) => ({ ...d, cols: Math.round(v) }), "cols")} />
            <Range label="Contrast" value={base.contrast} unit="×" min={0.5} max={2.5} step={0.05} onChange={(v) => update({ contrast: v })} />
            <Range label="Brightness" value={base.brightness} scale={100} unit="%" min={-0.5} max={0.5} step={0.01} onChange={(v) => update({ brightness: v })} />
            <Toggle label="Invert" checked={base.invert} onChange={(v) => update({ invert: v })} />
            <div>
              <p className="mk-section-label">Characters</p>
              <div className="mk-chips">
                {(Object.keys(CHAR_SETS) as CharSetKey[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className="mk-chip"
                    data-active={base.charSet === k}
                    aria-pressed={base.charSet === k}
                    title={CHAR_SETS[k].join("")}
                    onClick={() => update({ charSet: k })}
                  >
                    {CHARSET_LABELS[k]}
                    <span className="font-mono text-[11px]" aria-hidden>
                      {CHAR_SETS[k].filter((c) => c.trim() && c !== "⠀").slice(0, 3).join("")}
                    </span>
                  </button>
                ))}
                <button type="button" className="mk-chip" data-active={base.charSet === "custom"} aria-pressed={base.charSet === "custom"} onClick={() => update({ charSet: "custom" })}>
                  Custom
                </button>
              </div>
              {base.charSet === "custom" && (
                <label className="mt-3 flex flex-col gap-1.5 text-[12.5px] text-mk-muted">
                  Your characters, densest first. A space leaves gaps.
                  <input
                    type="text"
                    className="mk-input font-mono"
                    maxLength={64}
                    spellCheck={false}
                    autoComplete="off"
                    value={base.customChars}
                    onChange={(e) => update({ customChars: e.target.value })}
                  />
                </label>
              )}
            </div>
          </section>

          <section className="mk-panel flex flex-col gap-4">
            <h2 className="mk-panel-title">Appearance</h2>
            <Range label="Speed" value={base.speed} unit="×" min={0.1} max={3} step={0.1} onChange={(v) => update({ speed: v })} />
            <Range label="Character size" value={base.fontScale} scale={100} digits={0} unit="%" min={0.4} max={1.6} step={0.05} onChange={(v) => update({ fontScale: v })} />
            <div>
              <p className="mk-section-label">Colour</p>
              <div className="mk-chips">
                {COLOR_LABELS.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    className="mk-chip"
                    data-active={base.colorMode === m.value}
                    aria-pressed={base.colorMode === m.value}
                    onClick={() => update({ colorMode: m.value })}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              {base.colorMode === "tint" && (
                <div className="mt-3">
                  <ColorRow label="Tint" swatches={TINTS} value={base.tint} onChange={(v) => update({ tint: v })} />
                </div>
              )}
            </div>
            <ColorRow label="Background" swatches={BACKGROUNDS} value={base.background} onChange={(v) => update({ background: v })} />
          </section>

          <section className="mk-panel">
            <div className="mk-panel-head">
              <h2 className="mk-panel-title">Export</h2>
              <span className="text-xs text-mk-muted">Current frame</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <ExportButton onClick={copyText} done={done === "text"} icon={<Copy size={14} />}>
                Copy text
              </ExportButton>
              <ExportButton onClick={copyReact} done={done === "react"} icon={<Code size={14} />}>
                Copy React
              </ExportButton>
              <ExportButton onClick={copyHtml} done={done === "html"} icon={<Code size={14} />}>
                Copy HTML
              </ExportButton>
              <ExportButton onClick={saveSvg} done={done === "svg"} icon={<Download size={14} />}>
                Save SVG
              </ExportButton>
              <ExportButton onClick={downloadPng} done={done === "png"} icon={<Download size={14} />}>
                Save PNG
              </ExportButton>
              <ExportButton onClick={recordClip} done={done === "clip"} icon={<Film size={14} />} disabled={recording !== null}>
                {recording !== null ? `Recording ${Math.round(recording * 100)}%` : "Record clip"}
              </ExportButton>
            </div>
            <div className="mt-4">
              <Range label="Clip length" value={doc.clip} unit="s" min={2} max={15} disabled={recording !== null} onChange={(v) => store.set((d) => ({ ...d, clip: Math.round(v) }), "clip")} />
            </div>
            <p className="mb-0 mt-3 text-xs leading-relaxed text-mk-muted">
              React, HTML and SVG keep the colours of the current frame. The clip records the animation as video.
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
