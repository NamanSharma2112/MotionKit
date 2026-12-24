// node render.mjs [--layout wide|tall] [--stills 0,1.2,4] [--scale 0.5] [--fps 60] [--workers 4]
// Every worker plays the whole timeline on the virtual clock and photographs
// only its own frames, so a partial render matches the full one.
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { parseArgs } from "node:util";

const here = dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(import.meta.url)("playwright");
const { values: o } = parseArgs({ options: { layout: { type: "string", default: "wide" }, stills: { type: "string" }, scale: { type: "string", default: "1" }, fps: { type: "string", default: "60" }, workers: { type: "string", default: "4" }, out: { type: "string" } } });
const SECONDS = 16, fps = +o.fps, scale = +o.scale, frames = SECONDS * fps;
const out = resolve(o.out ?? join(here, "dist/frames", o.layout));
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// Fast camera moves are sampled four times over half a frame and averaged later.
const BLUR = [[0.18, 0.56], [1.18, 1.78], ...Array.from({ length: 9 }, (_, i) => [2.75 + i + 0.08, 2.75 + i + 0.38]), [13.22, 13.76]];
const SUB = 4;
const blurred = (t) => !o.stills && fps === 60 && BLUR.some(([a, b]) => t >= a && t <= b);

const stills = o.stills?.split(",").map((s) => Math.round(+s * fps));
const last = stills ? Math.max(...stills) : frames - 1;
const steps = [];
for (let i = 0; i <= last; i++)
  for (let k = 0; k < (blurred(i / fps) ? SUB : 1); k++) steps.push({ i, k, sub: blurred(i / fps), t: (i + (k / SUB) * 0.5) / fps });

const server = createServer((q, r) => {
  const f = join(here, "dist", new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html"));
  if (!existsSync(f)) return r.writeHead(404).end();
  const type = { html: "text/html", css: "text/css", js: "text/javascript", woff2: "font/woff2" }[f.split(".").pop()];
  r.writeHead(200, { "content-type": type }).end(readFileSync(f));
}).listen(0);
const url = `http://localhost:${server.address().port}/?layout=${o.layout}`;
const size = { wide: [1920, 1080], tall: [1080, 1350] }[o.layout];
const browser = await chromium.launch({ args: ["--force-color-profile=srgb",
  // The default tile budget is too small for this many layers at 2x: tiles go missing.
  "--force-gpu-mem-available-mb=8192",
  // Never photograph a frame before every tile has been drawn.
  "--run-all-compositor-stages-before-draw", "--disable-new-content-rendering-timeout", "--disable-checker-imaging", "--disable-lcd-text", "--font-render-hinting=none"] });
const shoot = (page) => page.screenshot({ type: "png", caret: "initial", animations: "allow" });
let retakes = 0;
const workers = stills ? Math.min(+o.workers, stills.length) : +o.workers;
await Promise.all(Array.from({ length: workers }, async (_, w) => {
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: scale });
  page.on("pageerror", (e) => console.log("page error:", e.message));
  await page.addInitScript({ path: join(here, "src/clock.js") });
  await page.goto(url);
  await page.evaluate(() => Promise.all(["500 20px Geist", "500 20px 'Geist Mono'"].map((f) => document.fonts.load(f))));
  const mine = (i) => (stills ? stills.indexOf(i) >= 0 && stills.indexOf(i) % workers === w : i % workers === w);
  let queue = [];
  const flush = async () => {
    if (queue.length) await page.evaluate(async (ts) => { for (const t of ts) await window.__step(t * 1000, window.__draw); }, queue);
    queue = [];
  };
  for (const s of steps) {
    queue.push(s.t);
    if (!mine(s.i)) continue;
    await flush();
    const name = `${String(s.i).padStart(4, "0")}${s.sub ? `-${s.k}` : ""}.png`;
    // Time is frozen here, so a finished frame photographs the same twice.
    let shot = await shoot(page);
    for (let tries = 0, before; tries < 8; tries++) {
      [before, shot] = [shot, await shoot(page)];
      if (shot.equals(before)) break;
      retakes++;
    }
    writeFileSync(join(out, name), shot);
  }
}));
await browser.close();
server.close();
console.log(`${o.layout}: rendered to ${out} (${retakes} retakes)`);
