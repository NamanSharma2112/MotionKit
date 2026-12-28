import { describe, expect, it } from "vitest";
import { DEFAULT_DOC, PRESETS, baseBg, buildCss, buildReact, buildTailwind, colorAt, customize, docToBg, driftPositions, gradientToBg, parseDoc, randomDoc, worstContrast, type Doc, type Kind } from "@/app/background/bg-lib";
import { bgToStyle } from "@/app/background/presets";

const KINDS: Kind[] = ["gradient", "mesh", "grid"];

describe("background editors", () => {
  it("opens every linear preset without changing how it looks", () => {
    for (const p of PRESETS.gradient.filter((x) => x.group === "Linear")) {
      const doc = customize({ ...DEFAULT_DOC, kind: "gradient", preset: p.id });
      expect(doc, p.id).not.toBeNull();
      expect(doc!.preset).toBeNull();
      const colours = (s: string) => s.match(/#[0-9a-f]{6}/g);
      expect(colours(gradientToBg(doc!.gradient).layers[0].image)).toEqual(colours(p.bg.layers[0].image));
    }
  });
  it("reads mesh presets back exactly", () => {
    const doc = { ...DEFAULT_DOC, kind: "mesh" as const, preset: "mesh-night" };
    expect(baseBg(customize(doc)!)).toEqual(baseBg(doc));
    expect(customize({ ...doc, preset: "glow-dark" })).toBeNull();
  });
  it("interpolates the colour of a new stop", () => {
    const stops = [{ id: 1, color: "#000000", position: 0 }, { id: 2, color: "#ffffff", position: 100 }];
    expect(colorAt(stops, 50)).toBe("#808080");
    expect(colorAt(stops, 0)).toBe("#000000");
    expect(colorAt([{ id: 1, color: "#ff0000", position: 40 }, stops[1]], 10)).toBe("#ff0000");
  });
});

describe("background exports", () => {
  const drifting: Doc = { ...DEFAULT_DOC, grain: 20, drift: 12 };
  it("keeps one position per painted layer while drifting", () => {
    const painted = String(bgToStyle(docToBg(drifting)).backgroundSize).split(", ").length;
    expect(driftPositions(drifting)[1].split(", ")).toHaveLength(painted);
    expect(driftPositions(drifting)[1].startsWith("0 0,")).toBe(true);
  });
  it("adds the animation and its reduced motion rule to every format", () => {
    for (const code of [buildCss(drifting), buildReact(drifting)]) expect(code).toMatch(/@keyframes[\s\S]+prefers-reduced-motion/);
    expect(buildTailwind(drifting)).toMatch(/motion-reduce:animate-none" \/>\n[\s\S]+@keyframes/);
    for (const code of [buildCss(DEFAULT_DOC), buildReact(DEFAULT_DOC), buildTailwind(DEFAULT_DOC)]) expect(code).not.toContain("keyframes");
  });
  it("measures the worst pixel", () => {
    expect(worstContrast([0, 0, 0, 255, 255, 255, 255, 255], "#ffffff")).toBeCloseTo(1, 5);
    expect(worstContrast([0, 0, 0, 255], "#ffffff")).toBeCloseTo(21, 5);
  });
});

describe("background state", () => {
  it("round-trips random documents of every kind", () => {
    for (const kind of KINDS) for (let i = 0; i < 20; i++) {
      const doc = randomDoc({ ...DEFAULT_DOC, kind });
      expect(baseBg(parseDoc(JSON.parse(JSON.stringify(doc))))).toEqual(baseBg(doc));
    }
  });
  it("survives garbage", () => {
    for (const bad of [null, 1, [], "x"]) expect(parseDoc(bad)).toBe(DEFAULT_DOC);
    const d = parseDoc({ kind: "gradient", preset: "nope", gradient: { stops: [{ color: "url(x)" }] }, mesh: { spots: [] }, grid: { pattern: "url(x)" } });
    expect(d.preset).toBeNull();
    expect(d.gradient.stops.length).toBeGreaterThanOrEqual(2);
    expect(d.mesh.spots.length).toBeGreaterThan(0);
    expect(buildCss(d)).not.toContain("url(");
  });
});
