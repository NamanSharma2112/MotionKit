import { describe, expect, it } from "vitest";
import { DEFAULT_DOC, parseDoc, toHtml, toReact, toRuns, toSvg } from "@/app/ascii/ascii-lib";
import { charsOf } from "@/app/ascii/engine";

describe("ascii settings", () => {
  it("round-trips its own output and survives junk", () => {
    expect(parseDoc(JSON.parse(JSON.stringify(DEFAULT_DOC)))).toEqual(DEFAULT_DOC);
    for (const junk of [null, 3, [], { base: 4 }, { base: { tint: "red;}", charSet: "__proto__", speed: "x" }, example: "nope", clip: 1e9 }]) {
      const doc = parseDoc(junk);
      expect(doc.base.tint).toMatch(/^#[0-9a-f]{6}$/);
      expect(doc.base.charSet).toBe("standard");
      expect(doc.example).toBe("orb");
      expect(doc.clip).toBeLessThanOrEqual(15);
    }
  });
  it("uses custom characters by code point, falling back when they are all blank", () => {
    expect(charsOf({ charSet: "custom", customChars: "🔥a " })).toEqual(["🔥", "a", " "]);
    expect(charsOf({ charSet: "custom", customChars: "   " }).length).toBeGreaterThan(3);
  });
});

describe("ascii exports", () => {
  // a a . b   /   blank row
  const rows = toRuns(["<", "<", "", "&", "", "", "", ""], ["#ff0000", "#ff0000", "", "#00ff00", "", "", "", ""], 4);
  it("merges one colour into one run and trims the tail", () => {
    expect(rows).toEqual([[{ text: "<< ", color: "#ff0000" }, { text: "&", color: "#00ff00" }], []]);
  });
  it("escapes markup", () => {
    expect(toHtml(rows, "#000000")).toContain('<span style="color:#ff0000">&lt;&lt; </span><span style="color:#00ff00">&amp;</span>');
    expect(toSvg(rows, "#000000", 4)).toContain('x="18"');
    expect(toSvg(rows, "#000000", 4)).not.toContain("<<");
  });
  it("only adds colour spans to React when there is more than one colour", () => {
    expect(toReact(rows, "#000000")).toContain('const COLORS = ["#ff0000","#00ff00"]');
    const mono = toReact(toRuns(["`", "$"], ["#ffffff", "#ffffff"], 2), "#000000");
    expect(mono).toContain('"`$"');
    expect(mono).not.toContain("COLORS");
  });
});
