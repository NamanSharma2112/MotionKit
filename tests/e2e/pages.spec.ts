import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = ["/", "/components", "/components/magnetic-button", "/templates", "/svg", "/shaders", "/ascii", "/isometric", "/shadow", "/background", "/css"];

for (const path of pages) {
  // Reduced motion renders differently, so it gets its own hydration check.
  for (const reducedMotion of ["no-preference", "reduce"] as const)
    test(`${path} loads clean with motion: ${reducedMotion}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    const problems: string[] = [];
    page.on("pageerror", (e) => problems.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") problems.push(m.text());
    });
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page).toHaveTitle(/^(?!.*MotionKit.*MotionKit).*MotionKit/);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, "horizontal overflow").toBeLessThanOrEqual(0);
    expect(problems).toEqual([]);
  });

  for (const colorScheme of ["light", "dark"] as const)
    test(`${path} is accessible in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme });
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    const serious = violations.filter((v) => v.impact === "critical" || v.impact === "serious");
    expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 6).join(" | ")}`)).toEqual([]);
  });
}

test("each page has its own title and description", async ({ request }) => {
  const seen = new Map<string, string>();
  for (const path of pages) {
    const html = await (await request.get(path)).text();
    const title = /<title>([^<]*)/.exec(html)?.[1] ?? "";
    const description = /<meta name="description" content="([^"]*)/.exec(html)?.[1] ?? "";
    expect(title, path).not.toBe("");
    expect(description, path).not.toBe("");
    expect(seen.get(title), `${path} repeats a title`).toBeUndefined();
    seen.set(title, path);
  }
});

test("unknown addresses get a real 404 page", async ({ page }) => {
  const res = await page.goto("/no-such-page");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/doesn’t exist/);
  await expect(page.getByRole("link", { name: "Browse components" })).toBeVisible();
});

test("security headers, robots, manifest and registry are served", async ({ request }) => {
  const home = (await request.get("/")).headers();
  expect(home["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(home["content-security-policy"]).not.toContain("unsafe-eval");
  expect(home["x-content-type-options"]).toBe("nosniff");
  expect(home["x-powered-by"]).toBeUndefined();
  expect(await (await request.get("/robots.txt")).text()).toContain("sitemap.xml");
  expect((await (await request.get("/manifest.webmanifest")).json()).name).toBe("MotionKit");
  const registry = await (await request.get("/r/registry.json")).json();
  expect(registry.items.length).toBeGreaterThan(30);
  for (const { name } of registry.items) {
    const item = await request.get(`/r/${name}.json`);
    expect(item.status(), name).toBe(200);
    expect((await item.json()).files[0].content.length, name).toBeGreaterThan(50);
  }
});
