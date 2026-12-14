import { test, expect } from "@playwright/test";
test.use({
  channel: "chrome",
  baseURL: "http://localhost:5180",
  viewport: { width: 1366, height: 900 },
});

test("enter the selected cell, split the axon pulse, then sweep to another lesson", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/analysis/limits");
  await page.locator(".cell").first().click();
  await expect(page.locator(".neuronDive")).toHaveCount(1);
  await expect(page.locator(".anatomy")).toBeVisible();
  await expect(page.locator(".neuronDive")).toHaveCount(0);
  const bursts = () =>
    page.locator(".anatomy").evaluate((el: HTMLCanvasElement) => {
      const c = el.getContext("2d")!;
      const d = el.width / 1170;
      const image = c.getImageData(974 * d, 36 * d, 191 * d, 366 * d);
      let above = 0,
        below = 0;
      for (let j = 0; j < image.data.length; j += 4) {
        const [r, g, b, a] = [
          image.data[j],
          image.data[j + 1],
          image.data[j + 2],
          image.data[j + 3],
        ];
        if (a < 140 || g < 148 || b < 203 || r > 115) continue;
        const y = j / (4 * image.width * d) + 36;
        if (y < 170) above++;
        if (y > 245) below++;
      }
      return Math.min(above, below);
    });
  await expect
    .poll(bursts, { timeout: 9600, intervals: [120] })
    .toBeGreaterThan(60);
  await page.locator(".chapterNav button").nth(3).click();
  await expect(page.locator(".chapterFlight")).toHaveCount(1);
  await expect(page.locator(".chapterNav [aria-current]")).toHaveText("03");
  await expect(page.locator(".chapterFlight")).toHaveCount(0);
  await page.locator(".chapterNav button").nth(1).click();
  await expect(page.locator(".chapterFlight")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.locator(".chapterFlight")).toHaveCount(0);
  await page.waitForTimeout(900);
  await expect(page).toHaveURL("/analysis/limits");
  expect(errors).toEqual([]);
});

test("touch sphere picking and reduced motion keep direct navigation", async ({
  browser,
}) => {
  const p = await browser.newPage({
    baseURL: "http://localhost:5180",
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  await p.goto("/analysis");
  await expect(p.locator(".orb[data-ready=true]")).toBeVisible();
  await p.locator(".globe").tap();
  await expect(p).toHaveURL("/analysis/limits");
  await expect(p.locator(".sky")).not.toHaveAttribute("inert", "");
  await expect(p.locator(".cell")).toHaveCount(7);
  await p.locator(".cell").first().tap();
  await p.locator(".chapterNav button").nth(4).tap();
  await expect(p.locator(".chapterNav [aria-current]")).toHaveText("04");
  await expect(p.locator(".chapterFlight,.neuronDive,.fracture")).toHaveCount(
    0,
  );
  await p.close();
});
