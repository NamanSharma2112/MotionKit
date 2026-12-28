import { describe, expect, it } from "vitest";
import { animatedSvg, exportCanvas } from "@/app/svg/exportCode";
import { parseDoc } from "@/app/svg/history";
import { asciiToSvg, pixelsToAscii, quantize, tidyLabels, traceLoops, vectorize, type Pixels } from "@/app/svg/imageToSvg";
import { flatten, insidePath, mapPoints, parsePath, simplify, smoothStroke, toPath, type XY } from "@/app/svg/path";
import { hitTest, shapeBounds, translateShape, type Shape } from "@/app/svg/shapes";

describe("path data", () => {
  it("resolves relative, shorthand and repeated commands", () => {
    expect(toPath(parsePath("m1 1 2 0h3v4H1z")!)).toBe("M 1 1 L 3 1 L 6 1 L 6 5 L 1 5 Z");
    expect(toPath(parsePath("M0 0C1 1 2 1 3 0S5-1 6 0")!)).toBe("M 0 0 C 1 1 2 1 3 0 C 4 -1 5 -1 6 0");
    expect(toPath(parsePath("M0,0q1,1 2,0t2,0")!)).toBe("M 0 0 Q 1 1 2 0 Q 3 -1 4 0");
  });
  it("continues from the start point after a close", () => {
    expect(toPath(parsePath("M5 5h2v2zl1 0")!)).toBe("M 5 5 L 7 5 L 7 7 Z L 6 5");
  });
  it("turns arcs with packed flags into accurate curves", () => {
    const d = "M-10 0a10 10 0 1120 0a10 10 0 01-20 0";
    for (const sub of flatten(d)) for (const [x, y] of sub) expect(Math.hypot(x, y)).toBeCloseTo(10, 1);
    const box = shapeBounds({ type: "path", id: "a", d, color: "#000000", width: 1, dash: "none", fill: "none", opacity: 1 });
    expect(box.w).toBeCloseTo(20, 1);
    expect(box.h).toBeCloseTo(20, 1);
  });
  it("rejects broken data", () => {
    for (const bad of ["", "L1 1", "M1", "M1 1 L2", "M0 0 X4", "M0 0 Z 5 5", "M0 0A1 1 0 5 1 2 2", 'M0 0"/><script>']) expect(parsePath(bad), bad).toBeNull();
  });
  it("transforms control points and tells holes from solid", () => {
    expect(mapPoints("M0 0Q1 2 3 4", (x, y) => [x * 2, y + 1])).toBe("M 0 1 Q 2 3 6 5");
    const ring = flatten("M0 0H10V10H0ZM3 3H7V7H3Z");
    expect(insidePath(ring, 1, 1)).toBe(true);
    expect(insidePath(ring, 5, 5)).toBe(false);
  });
  it("smooths a stroke with far fewer points and stays close to it", () => {
    const pts: XY[] = Array.from({ length: 200 }, (_, i) => [i, Math.sin(i / 15) * 30]);
    const d = smoothStroke(pts, 0.8);
    expect(parsePath(d)!.length).toBeLessThan(40);
    for (const [x, y] of flatten(d)[0]) expect(Math.abs(y - Math.sin(x / 15) * 30)).toBeLessThan(3);
    expect(simplify([[0, 0], [1, 0.01], [2, 0]], 0.1)).toEqual([[0, 0], [2, 0]]);
  });
});

const pixels = (rows: string[], map: Record<string, number[]>): Pixels => ({
  w: rows[0].length,
  h: rows.length,
  data: new Uint8ClampedArray(rows.flatMap((r) => [...r].flatMap((c) => map[c]))),
});
const MAP = { "#": [0, 0, 0, 255], "o": [255, 0, 0, 255], ".": [0, 0, 0, 0] };

describe("image tracing", () => {
  it("traces an outline and its hole in opposite directions", () => {
    const grid = ["....", ".##.", ".##.", "...."];
    expect(traceLoops((x, y) => grid[y][x] === "#", 4, 4)).toEqual([[[1, 1], [3, 1], [3, 3], [1, 3]]]);
    const ring = ["###", "#.#", "###"];
    const loops = traceLoops((x, y) => ring[y][x] === "#", 3, 3);
    expect(loops).toHaveLength(2);
    const signed = (p: XY[]) => p.reduce((a, [x, y], i) => a + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0) / 2;
    expect(loops.map(signed).sort((a, b) => a - b)).toEqual([-1, 9]);
  });
  it("keeps cells that only touch at a corner as separate loops", () => {
    const g = ["#.", ".#"];
    expect(traceLoops((x, y) => g[y][x] === "#", 2, 2)).toHaveLength(2);
  });
  it("covers every opaque pixel exactly once in pixel style", () => {
    const px = pixels(["##o.", "##oo", "oooo"], MAP);
    const layers = vectorize(px, { style: "pixel", colors: 4, smooth: 0, detail: 100 });
    const areaOf = (d: string) => [...d.matchAll(/h(\d+)v(\d+)/g)].reduce((a, m) => a + (Number(m[1]) * Number(m[2])) / 100, 0);
    expect(Object.fromEntries(layers.map((l) => [l.fill, areaOf(l.d)]))).toEqual({ "#000000": 4, "#ff0000": 7 });
  });
  it("leaves transparent images empty and every style parseable", () => {
    expect(quantize(pixels(["..", ".."], MAP), 4).palette).toEqual([]);
    const px = pixels(["#o#o#o", "o####o", "#o##o#", "oo##oo"], MAP);
    for (const style of ["trace", "pixel", "halftone", "triangle"] as const)
      for (const l of vectorize(px, { style, colors: 3, smooth: 60, detail: 100 })) expect(parsePath(l.d), style).not.toBeNull();
  });
  it("keeps a small distinct colour and stays on a round shape", () => {
    const n = 80;
    const data = new Uint8ClampedArray(n * n * 4);
    for (let i = 0; i < n * n; i++) {
      const [x, y] = [i % n, Math.floor(i / n)];
      const c = x > 38 && x < 42 && y > 38 && y < 42 ? [0, 0, 0] : Math.hypot(x + 0.5 - 40, y + 0.5 - 40) < 30 ? [30, 110, 255] : [255, 255, 255];
      data.set([...c, 255], i * 4);
    }
    const layers = vectorize({ data, w: n, h: n }, { style: "trace", colors: 3, smooth: 60, detail: 80 });
    expect(layers.map((l) => l.fill).sort()).toEqual(["#000000", "#1e6eff", "#ffffff"]);
    const outline = flatten(layers.find((l) => l.fill === "#1e6eff")!.d)[0];
    for (const [x, y] of outline) expect(Math.abs(Math.hypot(x / 10 - 40, y / 10 - 40) - 30)).toBeLessThan(0.8);
    const frame = flatten(layers.find((l) => l.fill === "#ffffff")!.d).flat();
    for (const c of [[0, 0], [800, 0], [800, 800], [0, 800]]) expect(frame).toContainEqual(c);
  });
  it("folds specks and edge blends away but keeps thin lines", () => {
    const run = (rows: string[], min: number) => {
      const index = Int16Array.from(rows.join(""), Number);
      tidyLabels(index, rows[0].length, rows.length, min);
      return [...index].join("").match(new RegExp(`.{${rows[0].length}}`, "g"));
    };
    expect(run(["00000", "00100", "00000"], 3)).toEqual(["00000", "00000", "00000"]);
    expect(run(["00211", "00211", "00211"], 2)).toEqual(["00111", "00111", "00111"]);
    expect(run(["00100", "00100", "00100"], 2)).toEqual(["00100", "00100", "00100"]);
  });
  it("writes one text element per row and keeps inner gaps", () => {
    const rows = pixelsToAscii(pixels([".#.#", "...."], MAP), false);
    expect(rows).toEqual([" @ @", ""]);
    expect(asciiToSvg(rows)).toBe('<text x="6" y="8" textLength="18">@\u00a0@</text>');
  });
});

const rect: Shape = { type: "rect", id: "r", x: 0, y: 0, w: 10, h: 10, rx: 0, color: "#ff0000", width: 0, fill: "#00ff00", opacity: 1 };
const curve: Shape = { type: "path", id: "p", d: "M 0 0 C 0 10 10 10 10 0 Z", color: "#ff0000", width: 2, dash: "none", fill: "#00ff00", opacity: 1, evenodd: true };

describe("canvas document", () => {
  it("round-trips real shapes and drops hostile ones", () => {
    const doc = { shapes: [rect, curve], board: { w: 24, h: 24 } };
    expect(parseDoc(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
    const bad = parseDoc({
      shapes: [{ ...curve, d: 'M0 0"><script>alert(1)</script>' }, { type: "image" }, null, { ...rect, id: '"><b', color: "url(x)", fill: "javascript:1", w: 1e99 }, rect, rect],
      board: { w: -4, h: "x" },
    });
    expect(bad.shapes).toHaveLength(3);
    expect(bad.shapes[0]).toMatchObject({ color: "#0b0b0c", fill: "none" });
    expect(new Set(bad.shapes.map((s) => s.id)).size).toBe(3);
    expect(bad.board).toEqual({ w: 1, h: 450 });
  });
  it("moves and hits filled curves", () => {
    expect(hitTest(curve, 5, 3, 0)).toBe(true);
    expect(hitTest(translateShape(curve, 100, 0), 5, 3, 0)).toBe(false);
  });
  it("omits absent strokes and camel-cases every JSX attribute", () => {
    const out = exportCanvas([rect, { ...curve, dash: "2 8" }], { w: 24, h: 24 });
    expect(out.svg).toContain('<rect x="0" y="0" width="10" height="10" fill="#00ff00" />');
    expect(out.jsx).toContain('fillRule="evenodd"');
    expect(out.jsx).not.toMatch(/\s[a-z]+-[a-z]+="/);
  });
  it("draws strokes, fades the rest", () => {
    const svg = animatedSvg([rect, curve, { ...curve, dash: "2 8" }], { w: 24, h: 24 }, { duration: 1, stagger: 0.1 });
    expect(svg.match(/pathLength="1"/g)).toHaveLength(1);
    expect(svg.match(/class="mk-fade"/g)).toHaveLength(2);
  });
});
