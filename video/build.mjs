// Bundles the film page: real components from ../app, Tailwind CSS and Geist.
import { build } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, "dist");
mkdirSync(dist, { recursive: true });
await build({
  entryPoints: [join(here, "src/main.tsx")],
  bundle: true,
  minify: true,
  format: "iife",
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  outfile: join(dist, "film.js"),
});
const from = join(here, "src/film.css");
const css = await postcss([tailwind()]).process(readFileSync(from, "utf8"), { from, to: join(dist, "film.css") });
writeFileSync(join(dist, "film.css"), css.css);
for (const [dir, file] of [["geist-sans", "Geist-Variable.woff2"], ["geist-mono", "GeistMono-Variable.woff2"]])
  cpSync(join(here, "node_modules/geist/dist/fonts", dir, file), join(dist, file));
writeFileSync(
  join(dist, "index.html"),
  '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="film.css"><div id="film"></div><script src="film.js"></script>',
);
