import { parseControls } from "./engine";
import type { ShaderPreset } from "./presets";

const cache = new Map<string, ReturnType<typeof parseControls>>();

/** Controls parsed from a preset's annotations, once per preset. */
export const controlsFor = (p: ShaderPreset) => {
  let c = cache.get(p.id);
  if (!c) {
    c = parseControls(p.source);
    cache.set(p.id, c);
  }
  return c;
};
