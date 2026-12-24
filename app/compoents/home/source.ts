"use client";

/* Component source lives in static JSON under /r and is only fetched when
   someone copies it, so it never weighs down a page. */

type RegistryItem = { files: { path: string; content: string }[] };
const cache = new Map<string, Promise<string>>();

export function loadSource(slug: string): Promise<string> {
  let hit = cache.get(slug);
  if (!hit) {
    hit = fetch(`/r/${slug}.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`Could not load ${slug}`);
        return res.json() as Promise<RegistryItem>;
      })
      .then(({ files }) =>
        files.length === 1
          ? files[0].content
          : files.map((f) => `// ─── ${f.path.split("/").pop()} ───\n${f.content.trimEnd()}\n`).join("\n"),
      );
    // Don't remember failures; the next click should try again.
    hit.catch(() => cache.delete(slug));
    cache.set(slug, hit);
  }
  return hit;
}

export const prefetchSource = (slug: string) => void loadSource(slug).catch(() => {});

/* Safari only allows clipboard writes inside the click itself, so the pending
   text is handed over as a promise wherever that is supported. */
export async function writeClipboard(text: string | Promise<string>) {
  if (typeof text === "string") return navigator.clipboard.writeText(text);
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
    try {
      const blob = text.then((t) => new Blob([t], { type: "text/plain" }));
      return await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
    } catch {
      // Fall through: some browsers reject promised items.
    }
  }
  return navigator.clipboard.writeText(await text);
}
