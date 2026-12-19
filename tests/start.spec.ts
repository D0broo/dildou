import { test, expect } from "@playwright/test";
test.use({ channel: "chrome", baseURL: "http://localhost:5180" });
test("the infinity trace waits for fonts and only plays on document load", async ({
  page,
}) => {
  let release!: () => void;
  const gate = new Promise<void>((done) => {
    release = done;
  });
  await page.route("**/Minecraft.woff2", async (route) => {
    await gate;
    await route.continue();
  });
  await page.addInitScript(() => localStorage.setItem("language", "uk"));
  await page.goto("/analysis/limits", { waitUntil: "domcontentloaded" });
  const status = page.getByRole("progressbar", { name: "Завантаження" });
  await expect(status).toBeVisible();
  try {
    await expect(page.locator(".cell")).toHaveCount(7);
    const image = () =>
      page.locator("#boot canvas").evaluate((el: HTMLCanvasElement) =>
        el
          .getContext("2d")!
          .getImageData(560, 200, 300, 150)
          .data.reduce((sum, x) => sum + x, 0),
      );
    const a = await image();
    await expect.poll(async () => (await image()) !== a).toBe(true);
    await page.waitForTimeout(1350);
    const percent = Number(await status.getAttribute("aria-valuenow"));
    expect(percent).toBeGreaterThan(0);
    expect(percent).toBeLessThan(100);
  } finally {
    release();
  }
  await expect(page.locator("#boot")).toHaveCount(0);
  const fonts = await page.evaluate(() =>
    Array.from(document.fonts)
      .filter((f) => f.status === "loaded")
      .map((f) => f.family.replaceAll('"', "")),
  );
  expect(fonts).toEqual(
    expect.arrayContaining(["Minecraft Rus", "NeuroMath UA"]),
  );
  await page.locator(".caption").first().click();
  await expect(page.locator(".anatomy")).toBeVisible();
  await expect(page.locator("#boot")).toHaveCount(0);
});
test("a stalled font cannot block the ready page and loads later", async ({
  page,
}) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const requested = page.waitForRequest("**/Minecraft.woff2");
  await page.route("**/Minecraft.woff2", async (route) => {
    await gate;
    await route.continue();
  });
  try {
    await page.goto("/analysis/limits", { waitUntil: "domcontentloaded" });
    await requested;
    await expect(page.locator(".cell")).toHaveCount(7);
    await expect(page.locator("#boot")).toHaveCount(0, { timeout: 8000 });
    await expect(page.locator("#root")).toHaveJSProperty("inert", false);
    expect(await page.evaluate(() => document.fonts.status)).toBe("loading");
  } finally {
    release();
  }
  await expect
    .poll(() =>
      page.evaluate(() => document.fonts.check('16px "Minecraft Rus"')),
    )
    .toBe(true);
  await expect(page.locator("#boot")).toHaveCount(0);
});
test("a failed app download offers a working retry", async ({ page }) => {
  const main = /\/(?:src\/main\.tsx|assets\/main-[\w-]+\.js)(?:\?.*)?$/;
  await page.route(main, (route) => route.abort());
  await page.goto("/analysis/limits", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#boot")).toContainText("Ошибка загрузки");
  await page.unroute(main);
  await page.getByRole("button", { name: "Повторить" }).click();
  await expect(page.locator(".cell")).toHaveCount(7);
  await expect(page.locator("#boot")).toHaveCount(0);
});
test("captions clear the neuron cores on wide and narrow screens in both languages", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/analysis/limits");
  await expect(page.locator(".caption")).toHaveCount(7);
  await expect(page.locator("#boot")).toHaveCount(0);
  for (const lang of ["RU", "UA"]) {
    await page.setViewportSize({ width: 1280, height: 820 });
    await page.getByText(lang, { exact: true }).click();
    for (const width of [1920, 1440, 1024, 961, 740, 540, 390, 320]) {
      await page.setViewportSize({ width, height: 820 });
      await expect(page.locator(".field")).toHaveClass(
        width > 960 ? /^field\s*$/ : /vertical/,
      );
      const valid = await page.locator(".cell").evaluateAll((cells) =>
        cells.every((cell) => {
          const a = cell.querySelector(".caption")!.getBoundingClientRect();
          const b = cell.querySelector(".arbor")!.getBoundingClientRect();
          const y = b.top + b.height / 2,
            x = b.left + b.width / 2;
          const gap = Math.max(
            a.top - y,
            y - a.bottom,
            a.left - x,
            x - a.right,
          );
          const title = cell.querySelector("strong")!;
          return (
            gap >= b.width * 0.36 &&
            title.scrollWidth <= title.clientWidth + 1 &&
            a.left >= 0 &&
            a.right <= innerWidth + 1
          );
        }),
      );
      expect(valid, lang + " " + width).toBe(true);
    }
  }
});
