"use client";

import { useEffect, useRef, useState } from "react";

const VERTEX = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

/* A handful of spheres melted together with a smooth minimum, ray-marched and
   lit by a painted studio: bright strips on a dark sweep read as chrome. */
const FRAGMENT = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform vec3 u_tint;
uniform float u_goo;

float smin(float a, float b, float k){
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
mat2 rot(float a){ float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }

float map(vec3 p){
  p.yz *= rot(u_mouse.y * 0.6);
  p.xz *= rot(u_mouse.x * 0.8 + u_time * 0.25);
  float t = u_time;
  float d = length(p) - 0.62;
  d = smin(d, length(p - vec3(sin(t * 0.9) * 0.72, cos(t * 0.7) * 0.42, sin(t * 0.5) * 0.4)) - 0.34, u_goo);
  d = smin(d, length(p - vec3(cos(t * 0.6) * 0.66, sin(t * 1.1) * 0.6, cos(t * 0.8) * 0.45)) - 0.27, u_goo);
  d = smin(d, length(p - vec3(sin(t * 0.5 + 2.0) * 0.6, cos(t * 0.8 + 1.0) * 0.72, sin(t * 0.7) * 0.5)) - 0.24, u_goo);
  return d;
}
vec3 normalAt(vec3 p){
  vec2 e = vec2(0.002, -0.002);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}
vec3 studio(vec3 r){
  // Bright sky over a dark floor, split by a hard horizon: the classic chrome cue.
  float h = r.y + 0.10 * sin(r.x * 2.6) - 0.05;
  vec3 sky = mix(vec3(1.0, 1.0, 1.02), vec3(0.36, 0.43, 0.56), smoothstep(0.0, 0.85, h));
  vec3 floorC = mix(vec3(0.03, 0.03, 0.05), vec3(0.62, 0.64, 0.70), smoothstep(-0.12, -1.0, h));
  vec3 c = mix(floorC, sky, smoothstep(-0.035, 0.035, h));
  c += vec3(1.1) * smoothstep(0.09, 0.0, abs(r.y - 0.68 + r.x * 0.15));
  c += vec3(0.5) * smoothstep(0.05, 0.0, abs(r.x + 0.7)) * smoothstep(-0.9, -0.1, r.y);
  c = mix(c, c * 0.45 + u_tint * 0.95, 0.75 * smoothstep(0.75, 0.0, length(r - normalize(vec3(0.75, -0.5, 0.35)))));
  c += u_tint * 0.18 * smoothstep(0.1, -0.9, r.y);
  return c;
}
void main(){
  vec2 uv = (gl_FragCoord.xy * 2.0 - u_res) / min(u_res.x, u_res.y);
  vec3 ro = vec3(0.0, 0.0, 3.2);
  vec3 rd = normalize(vec3(uv, -2.35));
  // Most of the canvas is empty: skip rays that miss the blob's bounds.
  float b = dot(ro, rd);
  float disc = b * b - (dot(ro, ro) - 1.44 * 1.44);
  if (disc < 0.0) { gl_FragColor = vec4(0.0); return; }
  float t = -b - sqrt(disc);
  float far = -b + sqrt(disc);
  float d = 1.0;
  float nearest = 1.0;
  float tn = t;
  for (int i = 0; i < 44; i++) {
    d = map(ro + rd * t);
    if (d / t < nearest) { nearest = d / t; tn = t; }
    if (d < 0.001 || t > far) break;
    t += d * 0.92;
  }
  // Coverage from the closest approach gives a soft, anti-aliased edge.
  float px = 1.6 / min(u_res.x, u_res.y);
  float alpha = 1.0 - smoothstep(0.0, px, nearest);
  if (alpha <= 0.0) { gl_FragColor = vec4(0.0); return; }
  // Rays that only graze the surface are shaded where they came closest.
  vec3 n = normalAt(ro + rd * tn);
  float fresnel = pow(1.0 - max(dot(n, -rd), 0.0), 4.0);
  vec3 c = studio(reflect(rd, n)) * mix(vec3(0.86), vec3(1.0), fresnel);
  c = c / (1.0 + c * 0.35);
  c = pow(c, vec3(0.86));
  gl_FragColor = vec4(c * alpha, alpha);
}`;

const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return Number.isNaN(n) ? [0.2, 0.45, 1] : [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export default function ChromeBlob({
  size = 260,
  tint = "#3b6dff",
  speed = 1,
  goo = 0.55,
}: {
  /** Canvas size in pixels. */
  size?: number;
  /** Hex colour of the light bouncing off the floor. */
  tint?: string;
  speed?: number;
  /** How readily the blobs melt together, 0.1 to 1. */
  goo?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const settings = useRef({ tint, speed, goo });
  const [unsupported, setUnsupported] = useState(false);

  useEffect(() => {
    settings.current = { tint, speed, goo };
  }, [tint, speed, goo]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) {
      const id = requestAnimationFrame(() => setUnsupported(true));
      return () => cancelAnimationFrame(id);
    }

    const shader = (type: number, source: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return s;
    };
    const program = gl.createProgram()!;
    const vs = shader(gl.VERTEX_SHADER, VERTEX);
    const fs = shader(gl.FRAGMENT_SHADER, FRAGMENT);
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const u = {
      res: uniform("u_res"),
      time: uniform("u_time"),
      mouse: uniform("u_mouse"),
      tint: uniform("u_tint"),
      goo: uniform("u_goo"),
    };

    // 1.5x is indistinguishable here and draws about half the pixels of 2x.
    let quality = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      canvas.width = canvas.height = Math.round(size * quality);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    let raf = 0;
    let last = 0;
    let time = 4;
    let slow = 0;

    let throttled = false;

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (throttled && now - last < 80) return;
      const s = settings.current;
      // On a weak GPU, trade resolution for a steady frame rate.
      if (!throttled) slow = last && now - last > 24 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 8) {
        // Still slow at half size means no real GPU: give the page its time back.
        if (quality <= 0.5) throttled = true;
        quality = Math.max(0.5, quality * 0.6);
        slow = 0;
        resize();
      }
      const dt = Math.min(now - (last || now), 100) / 1000;
      last = now;
      time += reduce ? 0 : dt * s.speed;
      mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 6);
      mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 6);
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.time, time);
      gl.uniform2f(u.mouse, mouse.x, mouse.y);
      gl.uniform3fv(u.tint, hexToRgb(s.tint));
      gl.uniform1f(u.goo, Math.max(0.05, s.goo));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.tx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / r.width));
      mouse.ty = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / r.height));
    };
    // The GPU does nothing while the canvas is off screen.
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      last = 0;
      if (!entry.isIntersecting) return;
      window.addEventListener("pointermove", onMove, { passive: true });
      raf = requestAnimationFrame(draw);
    });
    observer.observe(canvas);

    return () => {
      observer.disconnect();
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
      gl.deleteBuffer(buffer);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(program);
    };
  }, [size]);

  if (unsupported) {
    return (
      <div
        aria-hidden
        style={{ width: size * 0.6, height: size * 0.6 }}
        className="rounded-full bg-[radial-gradient(circle_at_32%_26%,#fff,#9ca3af_35%,#1f2937_70%,#6b7280)]"
      />
    );
  }
  return <canvas ref={canvasRef} aria-hidden style={{ width: size, height: size }} className="max-w-full" />;
}
