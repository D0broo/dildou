import { expect, test } from "@playwright/test";

test.use({
  channel: "chrome",
  baseURL: "http://localhost:5180",
  viewport: { width: 1366, height: 865 },
});

test("puzzles follow the pointer, break up, and leave a clean graph", async ({
  page,
}) => {
  await page.goto("/analysis");
  await expect(page.locator("#boot")).toHaveCount(0, { timeout: 12000 });
  const button = page.locator(".piece:enabled").nth(1);
  await expect(page.locator(".orb[data-ready=true]")).toBeVisible();
  await button.hover();
  await expect(button).toHaveAttribute("data-lit", "true");
  await page.waitForTimeout(1390);
  const globe = page.locator(".globe");
  await globe.hover();
  await expect(button).toHaveAttribute("data-lit", "true");
  await globe.click();
  await expect(page.locator(".fracture")).toBeVisible();
  await expect(page.locator(".cell")).toHaveCount(7);
  await expect(page.locator(".fracture")).toHaveCount(0);
  const background = () =>
    page.evaluate(
      () => getComputedStyle(document.body, "::before").backgroundImage,
    );
  expect(await background()).not.toContain("url(");
  await page.locator(".cell").first().click();
  await expect(page.locator(".anatomy")).toBeVisible();
  expect(await background()).not.toContain("url(");
});

test("axon illumination follows the pointer, fades, and leads into a section", async ({
  page,
}) => {
  await page.goto("/analysis/limits/function");
  await expect(page.locator("#boot")).toHaveCount(0, { timeout: 12000 });
  const neuron = page.locator(".anatomy");
  await expect(neuron).toBeVisible();
  await page.waitForTimeout(1200);
  const box = (await neuron.boundingBox())!;
  const move = (x: number, y: number) =>
    page.mouse.move(
      box.x + (box.width * x) / 1170,
      box.y + (box.height * y) / 428,
    );
  const bright = (x: number, y: number) =>
    neuron.evaluate(
      (el: HTMLCanvasElement, [x, y]) => {
        const d = el.width / 1170;
        const bytes = el
          .getContext("2d")!
          .getImageData((x - 24) * d, (y - 21) * d, 48 * d, 42 * d).data;
        let n = 0;
        for (let i = 0; i < bytes.length; i += 4)
          if (
            bytes[i] < 125 &&
            bytes[i + 1] > 140 &&
            bytes[i + 2] > 210 &&
            bytes[i + 3] > 140
          )
            n++;
        return n;
      },
      [x, y],
    );
  await move(371, 228);
  await expect.poll(() => bright(371, 228)).toBeGreaterThan(150);
  expect(await bright(704, 175)).toBeLessThan(30);
  await move(704, 175);
  await expect.poll(() => bright(704, 175)).toBeGreaterThan(150);
  await expect.poll(() => bright(371, 228)).toBeLessThan(30);
  await page.mouse.down();
  await page.mouse.up();
  await expect(page.locator(".lessonImpulse")).toHaveCount(1);
  await expect(page.locator("#part2")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".lessonImpulse")).toHaveCount(0);
  await expect(neuron).toHaveCSS("opacity", "1");
  await expect(page.locator(".study")).toBeHidden();
});

test("touch fallback uses moving paths and reduced motion skips both transitions", async ({
  browser,
}) => {
  const page = await browser.newPage({
    baseURL: "http://localhost:5180",
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  await page.goto("/");
  await expect(page.locator("#boot")).toHaveCount(0, { timeout: 12000 });
  const motion = () =>
    page
      .locator(".touchSignals .wiring > g")
      .first()
      .evaluate((p) => getComputedStyle(p).transform);
  const first = await motion();
  await expect.poll(motion).not.toBe(first);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator(".touchBrain button").first().tap();
  await page.locator(".piece:enabled").nth(1).tap();
  await expect(page.locator(".fracture")).toHaveCount(0);
  await page.locator(".cell").first().tap();
  await page.locator(".pin2").tap();
  await expect(page.locator("#part2")).toBeVisible();
  await expect(page.locator(".lessonImpulse")).toHaveCount(0);
  await page.close();
});
