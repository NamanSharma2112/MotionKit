/* SVG path data: parse anything into absolute M L C Q Z, transform it,
   flatten it for hit testing, and turn pointer trails into smooth curves. */

export type Seg = { c: "M" | "L" | "C" | "Q" | "Z"; p: number[] };
export type XY = [number, number];

const r2 = (n: number) => Math.round(n * 100) / 100 + 0;

export const toPath = (segs: Seg[]) => segs.map((s) => (s.c === "Z" ? "Z" : `${s.c} ${s.p.map(r2).join(" ")}`)).join(" ");

const ARGS: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

/** Elliptical arc to cubic segments (SVG 1.1, appendix F.6). */
function arc(x1: number, y1: number, rx: number, ry: number, deg: number, large: number, sweep: number, x2: number, y2: number): number[][] {
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  if (!rx || !ry || (x1 === x2 && y1 === y2)) return [[x1, y1, x2, y2, x2, y2]];
  const phi = (deg * Math.PI) / 180;
  const [cos, sin] = [Math.cos(phi), Math.sin(phi)];
  const [dx, dy] = [(x1 - x2) / 2, (y1 - y2) / 2];
  const px = cos * dx + sin * dy;
  const py = -sin * dx + cos * dy;
  const over = (px * px) / (rx * rx) + (py * py) / (ry * ry);
  if (over > 1) {
    rx *= Math.sqrt(over);
    ry *= Math.sqrt(over);
  }
  const den = rx * rx * py * py + ry * ry * px * px;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - den) / den));
  const cxp = (k * rx * py) / ry;
  const cyp = (-k * ry * px) / rx;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const a0 = Math.atan2((py - cyp) / ry, (px - cxp) / rx);
  let da = Math.atan2((-py - cyp) / ry, (-px - cxp) / rx) - a0;
  if (sweep && da < 0) da += Math.PI * 2;
  if (!sweep && da > 0) da -= Math.PI * 2;
  const n = Math.max(1, Math.ceil(Math.abs(da) / (Math.PI / 2) - 1e-9));
  const step = da / n;
  const t = (4 / 3) * Math.tan(step / 4);
  const at = (a: number, ox: number, oy: number) => {
    const ex = rx * (Math.cos(a) + ox * -Math.sin(a));
    const ey = ry * (Math.sin(a) + oy * Math.cos(a));
    return [cx + cos * ex - sin * ey, cy + sin * ex + cos * ey];
  };
  return Array.from({ length: n }, (_, i) => {
    const a = a0 + step * i;
    const b = a + step;
    return [...at(a, t, t), ...at(b, -t, -t), ...(i === n - 1 ? [x2, y2] : at(b, 0, 0))];
  });
}

/** Null when the data is not a valid path. */
export function parsePath(d: string): Seg[] | null {
  const out: Seg[] = [];
  let i = 0;
  const skip = () => {
    while (i < d.length && /[\s,]/.test(d[i])) i++;
  };
  const NUM = /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/iy;
  const number = (flag: boolean) => {
    skip();
    if (flag) return d[i] === "0" || d[i] === "1" ? Number(d[i++]) : NaN;
    NUM.lastIndex = i;
    const m = NUM.exec(d);
    if (!m) return NaN;
    i = NUM.lastIndex;
    return Number(m[0]);
  };
  let [x, y, sx, sy] = [0, 0, 0, 0];
  let prev: Seg | null = null;
  let prevCmd = "";
  let cmd = "";
  for (;;) {
    skip();
    if (i >= d.length) break;
    if (/[a-z]/i.test(d[i])) cmd = d[i++];
    else if (!cmd || /z/i.test(cmd)) return null;
    const up = cmd.toUpperCase();
    if (!(up in ARGS) || (!out.length && up !== "M")) return null;
    const p = Array.from({ length: ARGS[up] }, (_, k) => number(up === "A" && (k === 3 || k === 4)));
    if (!p.every(Number.isFinite)) return null;
    const rel = cmd !== up;
    const abs = p.map((v, k) => {
      if (!rel) return v;
      if (up === "V") return v + y;
      if (up === "A") return k === 5 ? v + x : k === 6 ? v + y : v;
      return v + (k % 2 ? y : x);
    });
    let seg: Seg;
    if (up === "Z") {
      seg = { c: "Z", p: [] };
      [x, y] = [sx, sy];
    } else if (up === "A") {
      const parts = arc(x, y, abs[0], abs[1], abs[2], abs[3], abs[4], abs[5], abs[6]);
      for (const part of parts.slice(0, -1)) out.push({ c: "C", p: part });
      seg = { c: "C", p: parts[parts.length - 1] };
    } else if (up === "H") seg = { c: "L", p: [abs[0], y] };
    else if (up === "V") seg = { c: "L", p: [x, abs[0]] };
    else if (up === "S") {
      const c = prev && /[CS]/.test(prevCmd) ? [2 * x - prev.p[2], 2 * y - prev.p[3]] : [x, y];
      seg = { c: "C", p: [...c, ...abs] };
    } else if (up === "T") {
      const c = prev && /[QT]/.test(prevCmd) ? [2 * x - prev.p[0], 2 * y - prev.p[1]] : [x, y];
      seg = { c: "Q", p: [...c, ...abs] };
    } else seg = { c: up as Seg["c"], p: abs };
    if (seg.c !== "Z") [x, y] = seg.p.slice(-2);
    if (up === "M") {
      [sx, sy] = [x, y];
      cmd = rel ? "l" : "L"; // further pairs after a move are lines
    }
    out.push(seg);
    prev = seg;
    prevCmd = up;
  }
  return out.length ? out : null;
}

/** Move every point (control points included) through `fn`. */
export function mapPoints(d: string, fn: (x: number, y: number) => XY): string {
  const segs = parsePath(d);
  if (!segs) return d;
  return toPath(
    segs.map((s) => {
      const p: number[] = [];
      for (let k = 0; k < s.p.length; k += 2) p.push(...fn(s.p[k], s.p[k + 1]));
      return { c: s.c, p };
    }),
  );
}

const flatCache = new Map<string, XY[][]>();
/** The path as polylines, one per subpath. Cached: hit testing asks on every move. */
export function flatten(d: string): XY[][] {
  const hit = flatCache.get(d);
  if (hit) return hit;
  const subs: XY[][] = [];
  let cur: XY[] = [];
  for (const { c, p } of parsePath(d) ?? []) {
    if (c === "M") {
      cur = [[p[0], p[1]]];
      subs.push(cur);
    } else if (c === "L") cur.push([p[0], p[1]]);
    else if (c === "Z") {
      const first = cur[0];
      cur.push([...first]);
      cur = [[...first]];
      subs.push(cur);
    } else {
      const [x0, y0] = cur[cur.length - 1];
      for (let k = 1; k <= 12; k++) {
        const t = k / 12;
        const u = 1 - t;
        cur.push(
          c === "C"
            ? [
                u * u * u * x0 + 3 * u * u * t * p[0] + 3 * u * t * t * p[2] + t * t * t * p[4],
                u * u * u * y0 + 3 * u * u * t * p[1] + 3 * u * t * t * p[3] + t * t * t * p[5],
              ]
            : [u * u * x0 + 2 * u * t * p[0] + t * t * p[2], u * u * y0 + 2 * u * t * p[1] + t * t * p[3]],
        );
      }
    }
  }
  // A lone point right after a close is the implicit restart, not a dot.
  const out = subs.filter((s, k) => s.length > 1 || k === 0 || k !== subs.length - 1);
  if (flatCache.size > 400) flatCache.clear();
  flatCache.set(d, out);
  return out;
}

export function insidePath(subs: XY[][], x: number, y: number): boolean {
  let inside = false;
  for (const pts of subs)
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i];
      const [xj, yj] = pts[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
  return inside;
}

/** Ramer–Douglas–Peucker: drop points that sit within `tol` of the line. */
export function simplify(pts: XY[], tol: number): XY[] {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = pts[a];
    const [dx, dy] = [pts[b][0] - ax, pts[b][1] - ay];
    const len2 = dx * dx + dy * dy;
    let far = tol;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const t = len2 ? Math.max(0, Math.min(1, ((pts[i][0] - ax) * dx + (pts[i][1] - ay) * dy) / len2)) : 0;
      const dist = Math.hypot(pts[i][0] - ax - t * dx, pts[i][1] - ay - t * dy);
      if (dist > far) {
        far = dist;
        at = i;
      }
    }
    if (at > 0) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

/** A pointer trail as a smooth curve through a simplified set of its points. */
export function smoothStroke(points: XY[], tol: number): string {
  const p = simplify(points, tol);
  if (p.length < 3) return toPath(p.map(([x, y], i) => ({ c: i ? "L" : "M", p: [x, y] })));
  const segs: Seg[] = [{ c: "M", p: [...p[0]] }];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i];
    const [b, c] = [p[i], p[i + 1]];
    const e = p[i + 2] ?? c;
    segs.push({ c: "C", p: [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, ...c] });
  }
  return toPath(segs);
}
