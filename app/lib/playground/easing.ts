/* Easing maths for the CSS playground: cubic-bezier sampling and springs that
   compile to the CSS linear() function. */

export type Bezier = [number, number, number, number];

const r = (v: number, d = 2) => String(Math.round(v * 10 ** d) / 10 ** d);

export const bezierCss = (b: Bezier) => `cubic-bezier(${b.map((v) => r(v)).join(", ")})`;

/** y for a given x on a cubic-bezier timing curve. */
export function sampleBezier([x1, y1, x2, y2]: Bezier, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const curve = (t: number, a: number, b: number) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3;
  // x(t) is monotonic for x1, x2 in [0, 1], so bisection always converges.
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (curve(mid, x1, x2) < x) lo = mid;
    else hi = mid;
  }
  return curve((lo + hi) / 2, y1, y2);
}

export type Spring = { stiffness: number; damping: number; mass: number };

/** Position of a spring released from 0 towards 1, `t` seconds in. */
export function springAt({ stiffness, damping, mass }: Spring, t: number): number {
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  if (Math.abs(zeta - 1) < 1e-4) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));
  }
  const root = w0 * Math.sqrt(zeta * zeta - 1);
  const a = -zeta * w0 + root;
  const b = -zeta * w0 - root;
  return 1 - (b * Math.exp(a * t) - a * Math.exp(b * t)) / (b - a);
}

/** Seconds until the spring stays within 0.5% of its target (capped at 4s). */
export function springDuration(s: Spring): number {
  const step = 1 / 120;
  let last = 0;
  for (let t = 0; t <= 4; t += step) if (Math.abs(1 - springAt(s, t)) > 0.005) last = t;
  return Math.min(4, Math.max(0.1, last + step));
}

/** `linear(...)` stops for the spring; pair it with springDuration(). */
export function springCss(s: Spring, points = 40): string {
  const total = springDuration(s);
  const stops = Array.from({ length: points + 1 }, (_, i) => (i === points ? "1" : r(springAt(s, (total * i) / points), 3)));
  return `linear(${stops.join(", ")})`;
}
