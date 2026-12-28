/* Record a canvas to MP4 where the browser can encode it, WebM otherwise. */

const TYPES = ["video/mp4;codecs=avc1", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];

export type Recording = {
  /** Resolves with the clip, or null when cancelled. */
  done: Promise<{ blob: Blob; ext: "mp4" | "webm" } | null>;
  cancel: () => void;
};

/** Returns null when the browser can't record a canvas. */
export function recordCanvas(canvas: HTMLCanvasElement, seconds: number, onProgress: (fraction: number) => void): Recording | null {
  if (typeof MediaRecorder === "undefined" || !("captureStream" in canvas)) return null;
  const mime = TYPES.find((m) => MediaRecorder.isTypeSupported(m));
  let recorder: MediaRecorder;
  let stream: MediaStream;
  try {
    stream = canvas.captureStream(60);
    recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 12_000_000 });
    recorder.start();
  } catch {
    return null;
  }
  const started = performance.now();
  const chunks: Blob[] = [];
  let cancelled = false;
  const stop = () => {
    if (recorder.state !== "inactive") recorder.stop();
  };
  const timer = setInterval(() => onProgress(Math.min(1, (performance.now() - started) / (seconds * 1000))), 100);
  const stopAt = setTimeout(stop, seconds * 1000);
  const done: Recording["done"] = new Promise((resolve) => {
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    recorder.onstop = () => {
      clearInterval(timer);
      clearTimeout(stopAt);
      stream.getTracks().forEach((t) => t.stop());
      const type = recorder.mimeType || mime || "video/webm";
      resolve(cancelled || !chunks.length ? null : { blob: new Blob(chunks, { type }), ext: type.includes("mp4") ? "mp4" : "webm" });
    };
  });
  return {
    done,
    cancel: () => {
      cancelled = true;
      stop();
    },
  };
}
