export const clamp = (u: number) => Math.min(1, Math.max(0, u));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export type Ease = (u: number) => number;
export const inOut: Ease = (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);
export const smooth: Ease = (u) => u * u * (3 - 2 * u);
export const fast: Ease = (u) => 1 - (1 - u) ** 4;
export const back: Ease = (u) => 1 + 2.32 * (u - 1) ** 3 + 1.32 * (u - 1) ** 2;
/** Up and back down over 0..1, for travel along an arc. */
export const arc = (u: number) => Math.sin(Math.PI * clamp(u));
export const seg = (t: number, a: number, b: number, ease: Ease = smooth) => ease(clamp((t - a) / (b - a)));

/** Keyframes: [time, value, ease into it]. */
export function track(t: number, keys: [number, number, Ease?][]) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [b, v, ease = smooth] = keys[i], [a, from] = keys[i - 1];
    if (t <= b) return lerp(from, v, ease((t - a) / (b - a)));
  }
  return keys[keys.length - 1][1];
}
