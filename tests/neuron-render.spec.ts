import { expect, test, type Locator } from "@playwright/test";
test.use({
  channel: "chrome",
  baseURL: "http://localhost:5180",
  viewport: { width: 1440, height: 900 },
});

// Simulate a high polling rate without tying the assertion to monitor speed.
async function burst(canvas: Locator) {
  return canvas.evaluate(async (el: HTMLCanvasElement) => {
    const original = el.getBoundingClientRect;
    const host = el.parentElement!;
    const box = original.call(el);
    let reads = 0;
    el.getBoundingClientRect = () => {
      reads++;
      return original.call(el);
    };
    try {
      for (let i = 0; i < 24; i++)
        host.dispatchEvent(
          new PointerEvent("pointermove", {
            bubbles: true,
            pointerType: "mouse",
            isPrimary: true,
            pointerId: 1,
            clientX: box.left + box.width * (0.4 + i / 240),
            clientY: box.top + box.height * 0.5,
          }),
        );
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      return reads;
    } finally {
      el.getBoundingClientRect = original;
    }
  });
}
test("pointer bursts are sampled once and a covered map stops painting", async ({
  page,
}) => {
  await page.goto("/analysis/limits");
  await expect(page.locator("#boot")).toHaveCount(0, { timeout: 12000 });
  const cell = page.locator(".cell").first();
  await expect(cell).toBeVisible();
  const counts = await page.evaluateHandle(() => {
    const frames = { map: 0, diagram: 0 };
    const clear = CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.clearRect = function (x, y, w, h) {
      if (this.canvas.matches(".arbor,.signal")) frames.map++;
      if (this.canvas.matches(".anatomy")) frames.diagram++;
      clear.call(this, x, y, w, h);
    };
    return frames;
  });
  const map = () => counts.evaluate((f) => f.map);
  const neuron = () => counts.evaluate((f) => f.diagram);
  await expect.poll(map).toBeGreaterThan(2);
  expect(await burst(cell.locator(".arbor"))).toBeLessThanOrEqual(1);
  await cell.click();
  await expect(page.locator(".anatomy")).toBeVisible();
  await expect(page.locator(".neuronDive")).toHaveCount(0);
  const stopped = await map();
  const before = await neuron();
  expect(await burst(page.locator(".anatomy"))).toBeLessThanOrEqual(1);
  await expect.poll(neuron).toBeGreaterThan(before + 4);
  expect(await map()).toBe(stopped);
  await page.locator(".preferencesKey").click();
  await expect(page.locator("dialog[open]")).toBeVisible();
  const held = await neuron();
  await page.evaluate(async () => {
    for (let i = 0; i < 10; i++) await new Promise(requestAnimationFrame);
  });
  expect(await neuron()).toBe(held);
  await page.keyboard.press("Escape");
  await expect.poll(neuron).toBeGreaterThan(held);
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL("/analysis/limits");
  await expect.poll(map).toBeGreaterThan(stopped + 10);
});
