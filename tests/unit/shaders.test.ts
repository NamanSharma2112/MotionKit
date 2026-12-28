import { describe, expect, it } from "vitest";
import { bakeDefaults, parseControls } from "@/app/shaders/engine";
import { componentName, htmlPage, reactComponent } from "@/app/shaders/exporters";
import { controlsFor } from "@/app/shaders/controls-cache";
import { presets } from "@/app/shaders/presets";
import { DEFAULT_DOC, fromShadertoy, isShadertoy, parseDoc, randomValues, shadertoyGaps, shareDoc } from "@/app/shaders/shader-lib";

const TOY = "void mainImage(out vec4 fragColor, in vec2 fragCoord) { fragColor = vec4(fragCoord / iResolution.xy, sin(iTime), 1.0); }";

describe("shader state", () => {
  it("round-trips and rejects junk", () => {
    const p = presets[0];
    const doc = { ...DEFAULT_DOC, preset: p.id, values: { [p.id]: randomValues(controlsFor(p)) }, library: [{ id: "a", name: "Mine", code: "x" }] };
    expect(parseDoc(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
    const bad = parseDoc({ preset: "nope", values: { [p.id]: { constructor: 1, u_nope: 5 } }, customValues: { "a b": 1, ok: 2, c: "url(x)" }, library: [1, { code: 4 }], quality: 9 });
    expect(bad).toMatchObject({ preset: DEFAULT_DOC.preset, values: {}, customValues: { ok: 2 }, library: [], quality: "2" });
  });
  it("shares only what is on screen", () => {
    const doc = { ...DEFAULT_DOC, code: "secret draft", library: [{ id: "a", name: "Mine", code: "x" }] };
    expect(JSON.stringify(shareDoc(doc))).not.toMatch(/secret|Mine/);
    expect(shareDoc({ ...doc, mode: "custom" })).toMatchObject({ code: "secret draft" });
    expect(shareDoc({ ...doc, mode: "custom" })).not.toHaveProperty("library");
  });
  it("keeps random values inside every preset's ranges", () => {
    for (const p of presets)
      for (let i = 0; i < 20; i++) {
        const v = randomValues(controlsFor(p));
        for (const c of controlsFor(p)) {
          if (c.kind === "color") expect(v[c.name]).toMatch(/^#[0-9a-f]{6}$/);
          else {
            expect(v[c.name]).toBeGreaterThanOrEqual(c.min);
            expect(v[c.name]).toBeLessThanOrEqual(c.max);
          }
        }
      }
  });
});

describe("shadertoy", () => {
  it("spots a paste and wraps it once", () => {
    expect(isShadertoy(TOY)).toBe(true);
    const out = fromShadertoy(TOY);
    expect(isShadertoy(out)).toBe(false);
    expect(out.startsWith("#version 300 es\n")).toBe(true);
    expect(out).not.toContain("u_mouse");
    expect(fromShadertoy(`${TOY}\nvec2 m = iMouse.xy;`)).toContain("uniform vec2 u_mouse;");
  });
  it("names the inputs it can't provide", () => {
    expect(shadertoyGaps("texture(iChannel0, uv) + iChannel0 + iDate.x")).toEqual(["iChannel0", "iDate"]);
  });
});

describe("shader exports", () => {
  const source = "precision highp float;\nuniform float u_time;\nuniform float u_x; // @range 0 10 3 X\nvoid main() { gl_FragColor = vec4(`${u_x}`); } // </script>";
  const controls = parseControls(source);
  const opts = { name: "2 fast!", source, controls, values: { u_x: 7 }, speed: 1, maxDpr: 1 };
  it("bakes tweaks into the annotations", () => {
    expect(bakeDefaults(source, controls, { u_x: 7 })).toContain("@range 0 10 7 X");
  });
  it("produces valid names and escapes the source", () => {
    expect(componentName(opts.name)).toBe("Shader2FastShader");
    const react = reactComponent(opts);
    expect(react).toContain("\\`\\${u_x}\\`");
    expect(react).toContain("u_x: 7,");
    const html = htmlPage(opts);
    expect(html.match(/<\/script/g)).toHaveLength(1);
    expect(html).not.toMatch(/: number|as WebGL|\)!/);
  });
});
