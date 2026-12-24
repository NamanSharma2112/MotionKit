"use client";

import { useEffect, useRef } from "react";

export type GlobeMarker = { lat: number; lng: number; label?: string };

/* Land mask, 96 x 48 cells, one bit each. Rasterised from Natural Earth
   (public domain), so the globe needs no texture download. */
const LAND =
  "000000000000000000000000000000000000000000000000000003fbfff0000c00400000000082e7ffe0080000180000" +
  "0001d7d07fc0000207ff40000fef7d4c3f800780afffffffdfffff8c3c301d9fffffffff0ffffe1818007bffffffffee" +
  "020ffe1e000011fffffff8200007ffdf80012ffffffff8200003ffff0001fffffffff8000001fffe0001fffffffff800" +
  "0001fff80003961bfffff6000001fff000072dfbffffc4000000fff00002e03fffff280000007fc00007f67fffff0000" +
  "00003c200007fffbffff000000001c00000fffbe3fff000000000c90000fffdf1e70000000000700000fffdc0c788000" +
  "00000040000fffe0083800000000000f000ffff80c0140000000001fc0077ff8000100000000001fe0001ff000320000" +
  "0000003ff0003fe0001610000000003ffe001fc0000006000000001ffe001fe0000001000000000ffc001fe000001000" +
  "00000007fc001fc800007a0000000007f8000f880001ff0000000007e0000f880003ff8000000007e0000f800003ff80" +
  "00000007c00007000001df800000000780000000000007020000000e0000000000000002000000060000000000000004" +
  "0000000c00000000000000000000000c0000000000000000000000040000000000000000000000000000000000000000" +
  "000000000000000000000000000000000000000000000000000000020000005fe7ffffc000000c87000ffffffffffff8" +
  "00ffffe000fffffffffffff0007ffff930ffffffffffffe0a0fffffffffffffffffffffeffffffffffffffffffffffff";
const COLS = 96;
const ROWS = 48;

const isLand = (lat: number, lng: number) => {
  const col = Math.min(COLS - 1, Math.floor(((lng + 180) / 360) * COLS));
  const row = Math.min(ROWS - 1, Math.floor(((90 - lat) / 180) * ROWS));
  const nibble = parseInt(LAND[row * (COLS / 4) + (col >> 2)], 16);
  return ((nibble >> (3 - (col & 3))) & 1) === 1;
};

type Vec = [number, number, number];
const RAD = Math.PI / 180;
const toVec = (lat: number, lng: number): Vec => [
  Math.cos(lat * RAD) * Math.sin(lng * RAD),
  Math.sin(lat * RAD),
  Math.cos(lat * RAD) * Math.cos(lng * RAD),
];

/* Evenly spread points on a sphere (a Fibonacci spiral), kept only over land. */
function landDots(total: number): Vec[] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const dots: Vec[] = [];
  for (let i = 0; i < total; i++) {
    const y = 1 - (2 * (i + 0.5)) / total;
    const lat = Math.asin(y) / RAD;
    const lng = (((i * golden) / RAD) % 360) - 180;
    if (isLand(lat, lng)) dots.push(toVec(lat, lng));
  }
  return dots;
}

/* Great-circle arc between two markers, lifted off the surface mid-way. */
function arcPoints(a: Vec, b: Vec, steps = 40): Vec[] {
  const angle = Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  const sin = Math.sin(angle) || 1;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const wa = Math.sin((1 - t) * angle) / sin;
    const wb = Math.sin(t * angle) / sin;
    const lift = 1 + Math.sin(Math.PI * t) * angle * 0.16;
    return [0, 1, 2].map((k) => (a[k] * wa + b[k] * wb) * lift) as Vec;
  });
}

const DEFAULT_MARKERS: GlobeMarker[] = [
  { lat: 28.6, lng: 77.2, label: "Delhi" },
  { lat: 51.5, lng: -0.1, label: "London" },
  { lat: 40.7, lng: -74, label: "New York" },
  { lat: -23.5, lng: -46.6, label: "São Paulo" },
  { lat: 35.7, lng: 139.7, label: "Tokyo" },
  { lat: -33.9, lng: 151.2, label: "Sydney" },
];
const DEFAULT_ARCS: [number, number][] = [[0, 1], [1, 2], [2, 3], [0, 4], [4, 5], [0, 5]];

export default function DotGlobe({
  size = 300,
  dots = 3600,
  speed = 12,
  tilt = 18,
  accent = "#2f7bff",
  markers = DEFAULT_MARKERS,
  arcs = DEFAULT_ARCS,
}: {
  /** Diameter of the canvas in pixels. */
  size?: number;
  /** Points spread over the whole sphere; only those on land are drawn. */
  dots?: number;
  /** Idle spin in degrees per second. */
  speed?: number;
  /** Camera tilt in degrees. */
  tilt?: number;
  /** Marker and arc colour. Land dots use the current text colour. */
  accent?: string;
  markers?: GlobeMarker[];
  /** Pairs of marker indexes to connect. */
  arcs?: [number, number][];
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Kept outside the draw effect, so changing a prop doesn't reset the view.
  const view = useRef({ lng: -40, lat: 0, vx: 0, dragging: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const land = landDots(dots);
    const pins = markers.map((m) => toVec(m.lat, m.lng));
    const lines = arcs
      .filter(([a, b]) => pins[a] && pins[b])
      .map(([a, b]) => arcPoints(pins[a], pins[b]));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const radius = size * 0.4;
    const center = size / 2;
    const dot = Math.max(0.8, size / 230);

    let color = "";
    let raf = 0;
    let last = 0;
    let frame = 0;
    let time = 0;

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const dt = Math.min(now - (last || now), 50) / 1000;
      last = now;
      time += dt;
      const v = view.current;
      if (!v.dragging) {
        v.vx *= Math.pow(0.04, dt); // friction after a throw
        v.lng += v.vx * dt + (reduce.matches ? 0 : speed * dt);
        v.lat += (0 - v.lat) * Math.min(1, dt * 2);
      }
      // Follows theme changes without reading styles every frame.
      if (frame++ % 20 === 0) color = getComputedStyle(canvas).color;

      const sy = Math.sin(v.lng * RAD);
      const cy = Math.cos(v.lng * RAD);
      const sx = Math.sin((tilt + v.lat) * RAD);
      const cx = Math.cos((tilt + v.lat) * RAD);
      const project = (p: Vec): Vec => {
        const x = p[0] * cy + p[2] * sy;
        const z = p[2] * cy - p[0] * sy;
        return [center + x * radius, center - (p[1] * cx - z * sx) * radius, p[1] * sx + z * cx];
      };

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      ctx.fillStyle = color;
      ctx.globalAlpha = 0.045;
      ctx.beginPath();
      ctx.arc(center, center, radius, 0, Math.PI * 2);
      ctx.fill();

      // Dots are grouped into five brightness bands, so a frame is five fills
      // instead of a thousand.
      const bands: number[][] = [[], [], [], [], []];
      for (const p of land) {
        const [x, y, z] = project(p);
        if (z > 0) bands[Math.min(4, Math.floor(z * 5))].push(x, y);
      }
      bands.forEach((band, i) => {
        ctx.globalAlpha = 0.14 + i * 0.17;
        ctx.beginPath();
        const r = dot * (0.62 + i * 0.1);
        for (let k = 0; k < band.length; k += 2) {
          ctx.moveTo(band[k] + r, band[k + 1]);
          ctx.arc(band[k], band[k + 1], r, 0, Math.PI * 2);
        }
        ctx.fill();
      });

      ctx.strokeStyle = accent;
      ctx.lineCap = "round";
      lines.forEach((line, li) => {
        const points = line.map(project);
        const seen = ([x, y, z]: Vec) => z > 0 || Math.hypot(x - center, y - center) > radius;
        const head = ((time * 0.45 + li * 0.37) % 1.6) * line.length;
        for (let k = 1; k < points.length; k++) {
          if (!seen(points[k]) || !seen(points[k - 1])) continue;
          const behind = head - k;
          const glow = !reduce.matches && behind > 0 && behind < 14 ? 1 - behind / 14 : 0;
          ctx.globalAlpha = 0.28 + glow * 0.72;
          ctx.lineWidth = dot * (1 + glow * 1.2);
          ctx.beginPath();
          ctx.moveTo(points[k - 1][0], points[k - 1][1]);
          ctx.lineTo(points[k][0], points[k][1]);
          ctx.stroke();
        }
      });

      ctx.fillStyle = accent;
      pins.forEach((pin, i) => {
        const [x, y, z] = project(pin);
        if (z <= 0) return;
        const pulse = reduce.matches ? 0.4 : (time * 0.7 + i * 0.3) % 1;
        ctx.globalAlpha = (1 - pulse) * 0.35 * z;
        ctx.beginPath();
        ctx.arc(x, y, dot * (2.4 + pulse * 6), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.35 + z * 0.65;
        ctx.beginPath();
        ctx.arc(x, y, dot * 2.3, 0, Math.PI * 2);
        ctx.fill();
      });
    };

    // Nothing is drawn while the globe is off screen.
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      last = 0;
      if (entry.isIntersecting) raf = requestAnimationFrame(draw);
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [size, dots, speed, tilt, accent, markers, arcs]);

  const pointer = useRef({ x: 0, y: 0, t: 0 });
  const release = () => {
    view.current.dragging = false;
  };
  const names = markers.map((m) => m.label).filter(Boolean).join(", ");

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`Rotating globe${names ? ` marking ${names}` : ""}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        pointer.current = { x: e.clientX, y: e.clientY, t: e.timeStamp };
        view.current.dragging = true;
        view.current.vx = 0;
      }}
      onPointerMove={(e) => {
        const v = view.current;
        if (!v.dragging) return;
        const p = pointer.current;
        const dx = ((e.clientX - p.x) / size) * 150;
        v.lng += dx;
        v.lat = Math.max(-50, Math.min(50, v.lat + ((e.clientY - p.y) / size) * 110));
        v.vx = (dx / Math.max(e.timeStamp - p.t, 1)) * 1000;
        pointer.current = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      }}
      onPointerUp={release}
      onPointerCancel={release}
      style={{ width: size, height: size }}
      className="max-w-full cursor-grab touch-pan-y text-neutral-900 active:cursor-grabbing dark:text-white"
    />
  );
}
