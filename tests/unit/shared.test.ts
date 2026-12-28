import { describe, expect, it } from "vitest";
import { contrast, hexToRgb, hslToHex, randomPalette, wcagLevel } from "@/app/lib/playground/color";
import { bezierCss, sampleBezier, springAt, springCss, springDuration } from "@/app/lib/playground/easing";
import { COALESCE_MS, commit, createHistory, redo, undo } from "@/app/lib/playground/history";
import { buildShareUrl, decodeShare, encodeShare, readShareToken } from "@/app/lib/playground/share";
import { hex, list, num, oneOf } from "@/app/lib/playground/validate";

describe("share links", () => {
  it("round-trips small and large state, including unicode", async () => {
    for (const state of [{ a: 1, name: "héllo ✨" }, { rows: Array.from({ length: 500 }, (_, i) => ({ x: i, y: i * 2, c: "#ff0000" })) }]) {
      expect(await decodeShare(await encodeShare(state))).toEqual(state);
    }
  });
  it("compresses repetitive state", async () => {
    const state = { rows: Array.from({ length: 500 }, () => "#ff0000") };
    const token = await encodeShare(state);
    expect(token[0]).toBe("z");
    expect(token.length).toBeLessThan(JSON.stringify(state).length / 10);
  });
  it("returns null for damaged or oversized links instead of throwing", async () => {
    expect(await decodeShare("")).toBeNull();
    expect(await decodeShare("z!!!!")).toBeNull();
    expect(await decodeShare("znotdeflate")).toBeNull();
    expect(await decodeShare("jbm90anNvbg")).toBeNull();
    expect(await decodeShare(await encodeShare("x".repeat(3_000_000)))).toBeNull();
  });
  it("puts the state in the hash and reads it back", async () => {
    const url = await buildShareUrl("https://example.com/css#old", { a: 1 });
    expect(url.startsWith("https://example.com/css#s=")).toBe(true);
    expect(await decodeShare(readShareToken(new URL(url).hash)!)).toEqual({ a: 1 });
    expect(readShareToken("#faq")).toBeNull();
  });
});

describe("history", () => {
  it("coalesces one drag, separates different controls and pauses", () => {
    let h = createHistory(0);
    h = commit(h, 1, "x", 1000);
    h = commit(h, 2, "x", 1100);
    h = commit(h, 3, "x", 1200);
    expect(h.past).toEqual([0]);
    h = commit(h, 4, "y", 1300);
    h = commit(h, 5, "y", 1300 + COALESCE_MS + 1);
    expect(h.past).toEqual([0, 3, 4]);
  });
  it("undoes, redoes and drops the redo branch on a new edit", () => {
    let h = commit(commit(createHistory("a"), "b", null, 1), "c", null, 2);
    h = undo(undo(h));
    expect(h.present).toBe("a");
    h = redo(h);
    expect(h.present).toBe("b");
    h = commit(h, "d", null, 3);
    expect(redo(h)).toBe(h);
    expect(undo(createHistory(1)).present).toBe(1);
  });
  it("does not merge a new edit into an undone one", () => {
    let h = commit(createHistory(0), 1, "x", 100);
    h = commit(undo(h), 2, "x", 150);
    expect(undo(h).present).toBe(0);
  });
});

describe("validation", () => {
  it("clamps numbers and rejects NaN, strings and infinity", () => {
    expect(num(500, 0, 100, 5)).toBe(100);
    for (const bad of [NaN, Infinity, "7", null, undefined]) expect(num(bad, 0, 100, 5)).toBe(5);
  });
  it("only accepts hex colours, so CSS cannot be smuggled in", () => {
    expect(hex("#ABC", "#000000")).toBe("#aabbcc");
    for (const bad of ["red", "#12", "url(javascript:1)", "#ffffff;background:url(x)", 5]) expect(hex(bad, "#000000")).toBe("#000000");
  });
  it("filters lists and enums", () => {
    expect(oneOf("c", ["a", "b"], "a")).toBe("a");
    expect(list([1, "x", 2, 3], 2, (v) => (typeof v === "number" ? v : null))).toEqual([1, 2]);
    expect(list("nope", 5, () => 1)).toEqual([]);
  });
});

describe("colour", () => {
  it("matches known WCAG ratios", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
    expect([wcagLevel(21), wcagLevel(4.54), wcagLevel(3.2), wcagLevel(2)]).toEqual(["AAA", "AA", "AA large", "Fail"]);
  });
  it("converts and generates valid hex", () => {
    expect(hexToRgb("#f80")).toEqual([255, 136, 0]);
    expect(hslToHex(120, 100, 50)).toBe("#00ff00");
    for (const c of randomPalette(6)) expect(c).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe("easing", () => {
  it("samples beziers", () => {
    expect(sampleBezier([0, 0, 1, 1], 0.3)).toBeCloseTo(0.3, 3);
    expect(sampleBezier([0.42, 0, 0.58, 1], 0.5)).toBeCloseTo(0.5, 3);
    expect(sampleBezier([0.34, 1.56, 0.64, 1], 0.6)).toBeGreaterThan(1);
    expect(bezierCss([0.23, 1, 0.32, 1])).toBe("cubic-bezier(0.23, 1, 0.32, 1)");
  });
  it("springs start at 0, settle at 1, and only overshoot when underdamped", () => {
    const bouncy = { stiffness: 320, damping: 14, mass: 1 };
    const stiff = { stiffness: 100, damping: 40, mass: 1 };
    const critical = { stiffness: 100, damping: 20, mass: 1 };
    for (const s of [bouncy, stiff, critical]) {
      expect(springAt(s, 0)).toBeCloseTo(0, 6);
      expect(springAt(s, springDuration(s))).toBeCloseTo(1, 1);
    }
    const peak = (s: typeof bouncy) => Math.max(...Array.from({ length: 200 }, (_, i) => springAt(s, i / 100)));
    expect(peak(bouncy)).toBeGreaterThan(1.1);
    expect(peak(stiff)).toBeLessThanOrEqual(1);
    expect(springCss(bouncy)).toMatch(/^linear\(0, .+, 1\)$/);
  });
});
