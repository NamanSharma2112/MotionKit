import { describe, expect, it } from "vitest";
import { parseScene, sceneToReact, sceneToSvg, serializeScene, type Block } from "@/app/isometric/iso";
import { EXAMPLES } from "@/app/isometric/scenes";

/** Ids are new on every load, and a missing direction means 0. */
const strip = (blocks: Block[]) => blocks.map((b) => ({ ...b, id: "", dir: b.dir ?? 0 }));

describe("isometric scenes", () => {
  it("round-trips every example", () => {
    for (const ex of EXAMPLES) {
      const s = ex.make();
      const back = parseScene(JSON.parse(serializeScene(s)))!;
      expect(back.grid, ex.id).toBe(s.grid);
      expect(strip(back.blocks), ex.id).toEqual(strip(s.blocks));
    }
  });
  it("cleans hostile scenes", () => {
    expect(parseScene(null)).toBeNull();
    expect(parseScene({ blocks: "x" })).toBeNull();
    const s = parseScene({ grid: 1e9, blocks: [{ x: 1, y: 1, z: 1, color: '"/><script>', shape: "nope" }, { x: "a" }] })!;
    expect(s.blocks).toHaveLength(1);
    expect(s.blocks[0].color).toMatch(/^#[0-9a-f]{6}$/);
    expect(s.grid).toBeLessThanOrEqual(32);
    expect(parseScene({ blocks: [{ x: 5000, y: 1, z: 0 }] })?.blocks ?? []).toHaveLength(0);
    expect(parseScene({ blocks: [{ x: 1, y: 1, z: 9999 }] })?.blocks ?? []).toHaveLength(0);
  });
  it("exports React without raw ids or kebab-case attributes", () => {
    for (const ex of EXAMPLES) {
      const s = ex.make();
      const code = sceneToReact(s.blocks, 1, s.grid, { ground: true, grid: true });
      expect(code).not.toMatch(/\s[a-z]+-[a-z]+="(?!http)/);
      expect(code).not.toMatch(/id="|url\(#iso/);
      expect((code.match(/<path/g) ?? []).length).toBe((sceneToSvg(s.blocks, 1, s.grid, { ground: true, grid: true }).svg.match(/<path/g) ?? []).length);
    }
  });
});
