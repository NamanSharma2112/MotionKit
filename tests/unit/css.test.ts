import { describe, expect, it } from "vitest";
import {
  DEFAULTS,
  DEFAULT_DOC,
  PRESETS,
  buildCss,
  buildMotion,
  buildTailwind,
  paddingFor,
  parseDoc,
  presetDoc,
  randomDoc,
  resetGroup,
  resolve,
  setProp,
  stateDecls,
  transformOf,
} from "@/app/css/css-lib";

const lift = presetDoc(PRESETS.find((p) => p.name === "Lift card")!);

describe("css playground model", () => {
  it("stacks pressed on top of hover", () => {
    expect(resolve(lift, "press").shadow).toBe(14);
    const doc = setProp(setProp(DEFAULT_DOC, "hover", "rotate", 10), "press", "scale", 0.9);
    expect(resolve(doc, "press")).toMatchObject({ rotate: 10, scale: 0.9 });
  });
  it("drops an override that matches what it inherits", () => {
    const doc = setProp(DEFAULT_DOC, "hover", "rotate", 10);
    expect(setProp(doc, "hover", "rotate", 0).hover).toEqual({});
    // Matching Base is still a real change for Pressed when Hover differs.
    expect(setProp(doc, "press", "rotate", 0).press).toEqual({ rotate: 0 });
  });
  it("resets one group in one state", () => {
    expect(resetGroup(lift, "hover", "transform").hover).toEqual({ shadow: 34 });
    expect(resetGroup(lift, "base", "shape").base.width).toBe(DEFAULTS.width);
  });
  it("pads mismatched transform lists so they interpolate", () => {
    const doc = setProp(setProp(DEFAULT_DOC, "base", "rotate", 20), "hover", "ty", -8);
    const keep = paddingFor(doc);
    expect(transformOf(doc.base, keep)).toBe("translate(0px, 0px) rotate(20deg)");
    expect(transformOf(resolve(doc, "hover"), keep)).toBe("translate(0px, -8px) rotate(20deg)");
    expect(paddingFor(DEFAULT_DOC).size).toBe(0);
  });
});

describe("css playground exports", () => {
  it("emits only changed declarations, gated hover and a reduced motion rule", () => {
    const css = buildCss(lift);
    expect(css).toContain("@media (hover: hover)");
    expect(css).toContain(".element:active");
    expect(css).toContain("@keyframes element-in");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(stateDecls(lift, "hover").map(([k]) => k)).toEqual(["box-shadow", "transform"]);
  });
  it("leaves motion out when nothing moves", () => {
    const css = buildCss(DEFAULT_DOC);
    expect(css).not.toMatch(/transition|animation|@/);
    expect(buildMotion(DEFAULT_DOC)).not.toMatch(/whileHover|animate=/);
  });
  it("never leaves a space inside a Tailwind class", () => {
    for (const p of PRESETS) {
      const classes = buildTailwind(presetDoc(p)).split('className="')[1].split('"')[0].trim().split(/\s+/);
      for (const c of classes) {
        expect(c.split("[").length, c).toBe(c.split("]").length);
        expect(c.split("(").length, c).toBe(c.split(")").length);
      }
    }
  });
  it("writes a real spring for Motion and a linear() curve for CSS", () => {
    const doc = presetDoc(PRESETS.find((p) => p.name === "Pop badge")!);
    expect(buildMotion(doc)).toContain('type: "spring"');
    expect(buildCss(doc)).toContain("--element-ease: linear(");
  });
});

describe("css playground state", () => {
  it("survives a JSON round trip for presets and random looks", () => {
    for (const doc of [...PRESETS.map(presetDoc), ...Array.from({ length: 25 }, () => randomDoc())]) {
      expect(parseDoc(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
    }
  });
  it("turns garbage into a valid document", () => {
    for (const bad of [null, 4, [], {}, { base: 5, hover: [], timing: "x" }]) expect(parseDoc(bad)).toEqual(DEFAULT_DOC);
    const hostile = parseDoc({ base: { width: 1e9, c1: "url(https://x)", nope: 1 }, hover: { scale: "NaN" }, timing: { bezier: [9, 9, 9, 9] } });
    expect(hostile.base.width).toBe(320);
    expect(hostile.base.c1).toBe(DEFAULTS.c1);
    expect(hostile.base).not.toHaveProperty("nope");
    expect(hostile.timing.bezier).toEqual([1, 2, 1, 2]);
  });
});
