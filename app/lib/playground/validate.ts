/* Readers for untrusted state. Everything restored from a share link or
   localStorage goes through these, so a hand-edited URL can only ever produce
   values the controls could have produced. */

export type Dict = Record<string, unknown>;

export const isDict = (v: unknown): v is Dict => typeof v === "object" && v !== null && !Array.isArray(v);

export function num(v: unknown, min: number, max: number, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
}

export const bool = (v: unknown, fallback: boolean): boolean => (typeof v === "boolean" ? v : fallback);

export function oneOf<T extends string>(v: unknown, options: readonly T[], fallback: T): T {
  return typeof v === "string" && (options as readonly string[]).includes(v) ? (v as T) : fallback;
}

/** #rrggbb only, so a colour can be dropped into CSS without escaping. */
export function hex(v: unknown, fallback: string): string {
  if (typeof v !== "string") return fallback;
  if (/^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase();
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(v);
  return short ? `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`.toLowerCase() : fallback;
}

export function text(v: unknown, maxLength: number, fallback: string): string {
  return typeof v === "string" ? v.slice(0, maxLength) : fallback;
}

/** Parse each entry, drop the ones that fail, and cap the length. */
export function list<T>(v: unknown, max: number, parse: (item: unknown) => T | null): T[] {
  if (!Array.isArray(v)) return [];
  const out: T[] = [];
  for (const item of v) {
    if (out.length >= max) break;
    const parsed = parse(item);
    if (parsed !== null) out.push(parsed);
  }
  return out;
}
