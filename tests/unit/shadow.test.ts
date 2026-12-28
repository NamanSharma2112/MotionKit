import { describe, expect, it } from "vitest";
import {
  DEFAULT_DOC,
  MAX_LAYERS,
  PRESETS,
  boxShadow,
  buildCss,
  buildDropShadow,
  buildTailwind,
  buildTheme,
  buildTokens,
  darkLayers,
  elevation,
  parseDoc,
  parseShadow,
  randomDoc,
  withIds,
} from "@/app/shadow/shadow-lib";

const strip = (ls: { x: number }[]) => ls.map((l) => ({ ...l, id: undefined, visible: undefined }));

describe("shadow import", () => {
  it("reads values, declarations, whole rules and Tailwind classes", () => {
    const expected = [{ x: 0, y: 4, blur: 12, spread: -2, opacity: 0.15, color: "#0b0b0c", inset: false }];
    for (const src of [
      "0 4px 12px -2px rgba(11, 11, 12, 0.15)",
      "box-shadow: 0px 4px 12px -2px rgb(11 11 12 / 15%);",
      ".card { color: red; box-shadow: 0 4px 12px -2px rgba(11,11,12,.15) !important; padding: 4px }",
      "shadow-[0_4px_12px_-2px_rgba(11,11,12,0.15)]",
      "--shadow-md: 0 4px 12px -2px rgba(11, 11, 12, 0.15);",
      "0 0.25rem 0.75rem -2px #0b0b0c26",
    ]) {
      const got = parseShadow(src);
      expect(got, src).toHaveLength(1);
      expect(got![0].opacity).toBeCloseTo(0.15, 2);
      expect({ ...got![0], opacity: 0.15 }, src).toEqual(expected[0]);
    }
  });
  it("reads inset, several layers, colour first, hsl and names", () => {
    const got = parseShadow("inset 0 1px 0 white, hsl(0 100% 50% / 0.5) 2px 3px, 1px 1px #000")!;
    expect(got.map((l) => [l.inset, l.color, l.opacity, l.x, l.y])).toEqual([
      [true, "#ffffff", 1, 0, 1],
      [false, "#ff0000", 0.5, 2, 3],
      [false, "#000000", 1, 1, 1],
    ]);
  });
  it("rejects things that are not shadows", () => {
    for (const bad of ["", "none", "hello", "4px", "0 4px var(--x)", "0 4px 1px 1px 1px red", "color: red"]) expect(parseShadow(bad), bad).toBeNull();
  });
  it("reads back everything it writes", () => {
    for (const p of PRESETS) {
      const layers = withIds(p.layers);
      expect(strip(parseShadow(buildCss(layers, p.border))!), p.name).toEqual(strip(layers));
      expect(strip(parseShadow(buildTailwind(layers, p.border))!), p.name).toEqual(strip(layers));
    }
  });
  it("caps the number of layers", () => {
    expect(parseShadow(Array(40).fill("0 1px 2px #000").join(","))).toHaveLength(MAX_LAYERS);
  });
});

describe("shadow exports", () => {
  const { layers, border } = DEFAULT_DOC;
  it("keeps the current shadow as the md step", () => {
    const steps = elevation(layers);
    expect(steps.map((s) => s.name)).toEqual(["xs", "sm", "md", "lg", "xl"]);
    expect(boxShadow(steps[2].layers)).toBe(boxShadow(layers));
  });
  it("writes light and dark values", () => {
    expect(buildTheme(layers).match(/--shadow-md:/g)).toHaveLength(2);
    expect(buildCss(layers, border, true)).toContain(".dark .element");
    expect(buildTailwind(layers, border, true)).toContain("dark:shadow-[");
    expect(darkLayers(layers).every((l, i) => l.opacity > layers[i].opacity)).toBe(true);
  });
  it("leaves coloured glows alone in dark mode", () => {
    const glow = withIds(PRESETS.find((p) => p.name === "Coloured glow")!.layers);
    expect(darkLayers(glow).map((l) => l.color)).toEqual(glow.map((l) => l.color));
  });
  it("emits valid design tokens", () => {
    const tokens = JSON.parse(buildTokens(layers));
    expect(tokens.shadow.$type).toBe("shadow");
    expect(tokens.shadow.light.md.$value).toHaveLength(layers.length);
    expect(tokens.shadow.light.md.$value[0].blur).toEqual({ value: 2, unit: "px" });
  });
  it("drops inset layers from drop-shadow and halves blur", () => {
    expect(buildDropShadow(withIds([{ x: 0, y: 2, blur: 8, spread: 3, opacity: 1, color: "#000000", inset: false }]))).toContain("drop-shadow(0 2px 4px rgba(0, 0, 0, 1))");
    expect(buildDropShadow(withIds(PRESETS.find((p) => p.name === "Pressed")!.layers))).toContain("filter: none");
  });
});

describe("shadow state", () => {
  it("round-trips and sanitises", () => {
    for (let i = 0; i < 200; i++) {
      const doc = randomDoc(DEFAULT_DOC);
      const back = parseDoc(JSON.parse(JSON.stringify(doc)));
      expect(strip(back.layers)).toEqual(strip(doc.layers));
      expect({ ...back, layers: 0 }).toEqual({ ...doc, layers: 0 });
    }
    expect(parseDoc({ layers: "x" })).toBe(DEFAULT_DOC);
    const hostile = parseDoc({ layers: [{ x: 1e9, color: "url(x)" }, 5, null], background: "url(x)", border: { style: "groove" } });
    expect(hostile.layers).toHaveLength(1);
    expect(hostile.layers[0]).toMatchObject({ x: 64, color: "#0b0b0c" });
    expect(hostile.background).toBe("auto");
    expect(hostile.border.style).toBe(DEFAULT_DOC.border.style);
  });
});
