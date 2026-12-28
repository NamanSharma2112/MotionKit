import { expect, test, type Page } from "@playwright/test";

const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

/* Every playground: change something, undo it, find it after a reload, and
   open the same thing from a share link in a clean browser. */
const playgrounds: { path: string; change: (page: Page) => Promise<void>; state: (page: Page) => Promise<string> }[] = [
  ...["/css", "/shadow", "/background", "/ascii", "/shaders"].map((path) => ({
    path,
    change: async (page: Page) => {
      const slider = page.locator('main input[type="range"]').first();
      const before = await slider.inputValue();
      await slider.focus();
      // One press is one undo step, however slow the machine is.
      await page.keyboard.press("ArrowRight");
      if ((await slider.inputValue()) === before) await page.keyboard.press("ArrowLeft");
    },
    state: (page: Page) => page.locator('main input[type="range"]').first().inputValue(),
  })),
  {
    path: "/svg",
    change: async (page) => {
      await page.getByRole("button", { name: "Rectangle" }).click();
      const box = (await page.locator(".svg-stage").first().boundingBox())!;
      await page.mouse.move(box.x + 300, box.y + 250);
      await page.mouse.down();
      await page.mouse.move(box.x + 420, box.y + 330, { steps: 4 });
      await page.mouse.up();
    },
    state: (page) => page.locator("pre.mk-code").first().innerText(),
  },
  {
    path: "/isometric",
    change: async (page) => {
      const box = (await page.locator(".iso-stage").boundingBox())!;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    },
    // Blocks fade in and out, so count only what the export would hold.
    state: async (page) => {
      await page.getByRole("button", { name: "Copy JSON" }).click();
      await expect.poll(() => clipboard(page)).toContain('"blocks"');
      return clipboard(page);
    },
  },
];

for (const { path, change, state } of playgrounds) {
  test(`${path} undoes, saves and shares`, async ({ page, browser, baseURL }) => {
    await page.goto(path);
    if (path === "/isometric") await page.locator(".iso-stage .iso-face").first().waitFor();
    const before = await state(page);
    await change(page);
    await expect.poll(() => state(page)).not.toBe(before);
    const after = await state(page);

    await page.getByRole("button", { name: "Undo", exact: true }).first().click();
    await expect.poll(() => state(page)).toBe(before);
    await page.getByRole("button", { name: "Redo", exact: true }).first().click();
    await expect.poll(() => state(page)).toBe(after);

    await page.waitForTimeout(600); // saving is debounced
    await page.reload();
    if (path === "/isometric") await page.locator(".iso-stage .iso-face").first().waitFor();
    await expect.poll(() => state(page)).toBe(after);

    await page.getByRole("button", { name: /^(Share|Copy a link)/ }).click();
    await expect.poll(() => clipboard(page)).toContain(`${path}#s=`);
    const link = await clipboard(page);
    const other = await browser.newContext({ baseURL, permissions: ["clipboard-read", "clipboard-write"], viewport: { width: 1440, height: 900 } });
    const guest = await other.newPage();
    await guest.goto(link);
    await expect(guest.getByText("Opened from a shared link")).toBeVisible();
    await expect.poll(() => state(guest)).toBe(after);
    await guest.getByRole("button", { name: "Go back to my version" }).click();
    await expect.poll(() => state(guest)).toBe(before);
    await other.close();
  });
}

test("a damaged share link leaves the page usable", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/shadow#s=zNOT_REAL_DATA");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.getByText("Opened from a shared link")).toBeHidden();
  expect(errors).toEqual([]);
});

test("imports an SVG and exports it as code, PNG and animation", async ({ page }) => {
  await page.goto("/svg");
  await page.getByLabel("Import an SVG file").setInputFiles({
    name: "logo.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><script>window.hacked = 1</script><path d="M4 4h16v16z" fill="#1f6bff"/><circle cx="8" cy="16" r="3" fill="none" stroke="red"/></svg>'),
  });
  const code = page.locator("pre.mk-code").first();
  await expect(code).toContainText('viewBox="0 0 24 24"');
  await expect(code).not.toContainText("script");
  expect(await page.evaluate(() => "hacked" in window)).toBe(false);
  const png = page.waitForEvent("download");
  await page.getByRole("button", { name: "PNG" }).first().click();
  expect((await png).suggestedFilename()).toMatch(/\.png$/);
  await page.getByRole("tab", { name: "Animated" }).click();
  await expect(code).toContainText("@keyframes mk-draw");
});
