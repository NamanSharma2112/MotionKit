import { hexToRgb, isGLSL3, usesMouse, type Control, type UniformValues } from "./engine";

const escapeTemplate = (s: string) => s.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");

const num = (n: number) => String(Math.round(n * 1000) / 1000);

export const componentName = (name: string) =>
  name
    .replace(/[^A-Za-z0-9 ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join("")
    .replace(/^(\d)/, "Shader$1") + "Shader";

export type ExportOptions = {
  name: string;
  source: string;
  controls: Control[];
  values: UniformValues;
  speed: number;
  /** Highest device pixel ratio to render at. */
  maxDpr: number;
};

/* The runtime both exports share: DPR-aware sizing, pauses off-screen and in
   hidden tabs, honours prefers-reduced-motion, survives a lost GPU context and
   cleans up after itself. `ts` adds the type annotations. */
function runtime({ source, controls, values, speed, maxDpr }: ExportOptions, ts: boolean): string {
  const t = (annotation: string) => (ts ? annotation : "");
  const v3 = isGLSL3(source);
  const mouse = usesMouse(source);
  const uniforms = controls
    .map((c) => {
      const v = values[c.name] ?? c.def;
      const val = typeof v === "string" ? `[${hexToRgb(v).map(num).join(", ")}]` : num(v);
      return `  ${c.name}: ${val},${typeof v === "string" ? ` // ${v}` : ""}`;
    })
    .join("\n");
  const vertex = v3
    ? "#version 300 es\\nin vec2 a_position;\\nvoid main() { gl_Position = vec4(a_position, 0.0, 1.0); }"
    : "attribute vec2 a_position;\\nvoid main() { gl_Position = vec4(a_position, 0.0, 1.0); }";

  const mouseSetup = mouse
    ? `
  // Smoothed pointer position in 0–1 (y up), relative to the canvas.
  const uMouse = gl.getUniformLocation(program, "u_mouse");
  const mouse = [0.5, 0.5];
  const target = [0.5, 0.5];
  const onPointer = (e${t(": PointerEvent")}) => {
    const r = canvas.getBoundingClientRect();
    target[0] = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    target[1] = Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height));
  };
  window.addEventListener("pointermove", onPointer, { passive: true });
`
    : "";
  const mouseDraw = mouse
    ? `
    const k = 1 - Math.exp(-dt * 6);
    mouse[0] += (target[0] - mouse[0]) * k;
    mouse[1] += (target[1] - mouse[1]) * k;
    gl.uniform2f(uMouse, mouse[0], mouse[1]);`
    : "";

  return `const FRAGMENT = /* glsl */ \`${escapeTemplate(source)}\`;

const VERTEX = "${vertex}";

// Values tuned in the MotionKit shader playground.
const UNIFORMS${t(": Record<string, number | number[]>")} = {
${uniforms || "  // (no custom uniforms)"}
};

const SPEED = ${num(speed)};
const MAX_DPR = ${maxDpr};

/** Runs the shader on a canvas and returns a function that stops it. */
function start(canvas${t(": HTMLCanvasElement")})${t(": () => void")} {
  const gl = canvas.getContext("${v3 ? "webgl2" : "webgl"}", {
    alpha: false,
    antialias: false,
    premultipliedAlpha: false,
  })${t(" as WebGLRenderingContext | null")};
  if (!gl || gl.isContextLost()) return () => {};

  const compile = (type${t(": number")}, src${t(": string")}) => {
    const shader = gl.createShader(type)${t("!")};
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(shader));
    }
    return shader;
  };
  const program = gl.createProgram()${t("!")};
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.bindAttribLocation(program, 0, "a_position");
  gl.linkProgram(program);
  gl.useProgram(program);

  // One triangle that covers the whole canvas.
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  for (const [name, value] of Object.entries(UNIFORMS)) {
    const loc = gl.getUniformLocation(program, name);
    if (Array.isArray(value)) gl.uniform3fv(loc, value);
    else gl.uniform1f(loc, value);
  }
  const uTime = gl.getUniformLocation(program, "u_time");
  const uRes = gl.getUniformLocation(program, "u_resolution");
${mouseSetup}
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  let time = 0;
  let last = performance.now();
  let raf = 0;
  let onScreen = true;

  const draw = (${mouse ? "dt = 0" : ""}) => {${mouseDraw}
    gl.uniform1f(uTime, time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // Match the canvas buffer to its CSS size × devicePixelRatio, capped at MAX_DPR.
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    draw();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const frame = (now${t(": number")}) => {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    time += dt * SPEED;
    draw(${mouse ? "dt" : ""});
    raf = requestAnimationFrame(frame);
  };

  // Only animate while visible: on screen, tab in front, motion allowed.
  const update = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (!still.matches && onScreen && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  const io = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    update();
  });
  io.observe(canvas);
  document.addEventListener("visibilitychange", update);
  still.addEventListener("change", update);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    document.removeEventListener("visibilitychange", update);
    still.removeEventListener("change", update);${mouse ? `\n    window.removeEventListener("pointermove", onPointer);` : ""}
    gl.deleteProgram(program);
    gl.deleteBuffer(buffer);
  };
}`;
}

export function reactComponent(o: ExportOptions): string {
  return `"use client";

import { useEffect, useRef, type CSSProperties } from "react";

${runtime(o, true)}

export default function ${componentName(o.name)}({ className, style }: { className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let stop = start(canvas);
    // Browsers can take the GPU context away; stop cleanly and pick up again.
    const onLost = (e: Event) => {
      e.preventDefault();
      stop();
    };
    const onRestored = () => {
      stop = start(canvas);
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    return () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      stop();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={className}
      style={{ display: "block", width: "100%", height: "100%", ...style }}
    />
  );
}
`;
}

/** A complete page with no dependencies. The script also works on its own. */
export function htmlPage(o: ExportOptions): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${componentName(o.name)}</title>
<style>
  html, body { margin: 0; height: 100%; background: #000; }
  #shader { display: block; width: 100%; height: 100vh; height: 100dvh; }
</style>
</head>
<body>
<canvas id="shader" aria-hidden="true"></canvas>
<script type="module">
${runtime(o, false).replace(/<\/script/gi, "<\\/script")}

const canvas = document.getElementById("shader");
let stop = start(canvas);
// Browsers can take the GPU context away; stop cleanly and pick up again.
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  stop();
});
canvas.addEventListener("webglcontextrestored", () => {
  stop = start(canvas);
});
</script>
</body>
</html>
`;
}
