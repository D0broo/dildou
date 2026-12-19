import { expect, test } from "@playwright/test";

test.use({
  channel: "chrome",
  baseURL: "http://localhost:5180",
  viewport: { width: 1366, height: 850 },
});

test("a covered or offscreen globe stops drawing and resumes on return", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const clear = WebGL2RenderingContext.prototype.clear;
    const clearRect = CanvasRenderingContext2D.prototype.clearRect;
    let count = 0;
    Object.defineProperty(window, "globeFrames", { get: () => count });
    WebGL2RenderingContext.prototype.clear = function (mask) {
      if (
        this.canvas instanceof HTMLCanvasElement &&
        this.canvas.matches(".globe")
      )
        count++;
      clear.call(this, mask);
    };
    CanvasRenderingContext2D.prototype.clearRect = function (x, y, w, h) {
      if (this.canvas.matches(".globe")) count++;
      clearRect.call(this, x, y, w, h);
    };
  });
  await page.goto("/algebra");
  await expect(page.locator("#boot")).toHaveCount(0, { timeout: 12000 });
  const globe = page.locator(".orb[data-ready=true] .globe");
  const frames = () =>
    page.evaluate(() => Reflect.get(window, "globeFrames") as number);
  const paused = async () => {
    await expect(page.locator(".pieces")).toHaveAttribute("data-paused", "");
    const before = await frames();
    await page.evaluate(async () => {
      for (let i = 0; i < 10; i++) await new Promise(requestAnimationFrame);
    });
    expect(await frames()).toBe(before);
    return before;
  };
  await expect.poll(frames).toBeGreaterThan(2);
  await page.locator(".preferencesKey").click();
  const covered = await paused();
  await page.keyboard.press("Escape");
  await expect.poll(frames).toBeGreaterThan(covered + 1);
  await globe.evaluate(
    (el: HTMLCanvasElement) => (el.style.translate = "0 200vh"),
  );
  const away = await paused();
  await globe.evaluate((el: HTMLCanvasElement) =>
    el.style.removeProperty("translate"),
  );
  await expect.poll(frames).toBeGreaterThan(away + 1);
  await globe.hover();
  await expect(page.locator('.piece[data-lit="true"]')).toHaveCount(1);
});

test("the projection without WebGL still picks a topic after a round trip", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...options: unknown[]
    ) {
      return type === "webgl2"
        ? null
        : Reflect.apply(getContext, this, [type, ...options]);
    } as typeof getContext;
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/analysis");
  await expect(page.locator("#boot")).toHaveCount(0, { timeout: 12000 });
  const globe = page.locator(".orb[data-ready=true] .globe");
  await globe.hover();
  await expect(page.locator(".piece").nth(1)).toHaveAttribute(
    "data-lit",
    "true",
  );
  await globe.click();
  await expect(page).toHaveURL("/analysis/limits");
  await page.goBack();
  await expect(globe).toBeVisible();
  await globe.click();
  await expect(page).toHaveURL("/analysis/limits");
});
