import { test, expect } from "@playwright/test";
import { signalAt } from "../src/graph/paint";
import { mapCell } from "../src/graph/voxels";
import data from "../content/analysis/limits/topic.json" with { type: "json" };
test.use({ channel: "chrome", baseURL: "http://localhost:5180" });
test.describe.configure({ mode: "parallel" });
test("waves start at the crossing and return on both legs of the map", () => {
  const count = data.lessons.length;
  const last = count - 1;
  const at = (time: number) => signalAt(time, count);
  for (let step = 1; step <= 2 * last; step++) {
    const node = step <= last ? step : 2 * last - step;
    expect(at(step - 0.01).progress).toBe(0);
    expect(at(step)).toEqual({ position: node, node, progress: 0 });
    const leg = step % (2 * last);
    expect(at(leg + 0.1).node).toBe(node);
    expect(at(leg + 0.1).progress).toBeGreaterThan(0);
    expect(at(leg + 0.2).progress).toBeLessThan(at(leg + 0.4).progress);
    expect(at(leg + 0.4).progress).toBeCloseTo(1);
    expect(at(leg + 0.6).progress).toBeCloseTo(at(leg + 0.2).progress);
    expect(at(leg + 0.81).progress).toBe(0);
  }
  expect(at(last + 0.1).position).toBeCloseTo(at(last - 0.1).position);
  expect(at(2 * last)).toEqual(at(0));
});
test("the wave reaches short and long dendrites together and retraces them", () => {
  for (const index of data.lessons.keys()) {
    const branches = mapCell(index).filter((v) => v.part === 0);
    const tips = branches.filter((v) => v.phase > 0.99999);
    const radii = tips.map((v) => Math.hypot(v.x - 202, v.y - 202));
    expect(tips.length).toBeGreaterThanOrEqual(36);
    expect(Math.max(...radii) - Math.min(...radii)).toBeGreaterThan(30);
    expect(branches.every((v) => v.phase >= 0.1 && v.phase <= 1)).toBe(true);
    for (const offset of [0.14, 0.27, 0.36]) {
      const lit = (t: number) => {
        const { progress } = signalAt(index + t, data.lessons.length);
        return branches.filter((v) => Math.abs(v.phase - progress) < 0.079);
      };
      const outbound = lit(offset);
      expect(outbound.length).toBeGreaterThan(0);
      expect(lit(0.8 - offset)).toEqual(outbound);
    }
  }
});

test("hover separates actual pixels, follows the pointer and reassembles after re-entry", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/analysis/limits");
  await expect(page.locator("#boot")).toHaveCount(0);
  await page.locator(".hold").click();
  const link = page.locator(".cell").nth(2);
  const cell = link.locator(".arbor");
  const snapshot = () =>
    cell.evaluate((el: HTMLCanvasElement) => {
      const ctx = el.getContext("2d")!;
      const size = Math.round(el.width * 0.12);
      const start = Math.round((el.width - size) / 2);
      const data = ctx.getImageData(start, start, size, size).data;
      let solid = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 225) solid++;
      return solid;
    });
  const rest = await snapshot();
  // Inspect the outer branches in the same canvas, not just the neighbour.
  const outer = () =>
    cell.evaluate((el: HTMLCanvasElement) => {
      const ctx = el.getContext("2d")!;
      const data = ctx.getImageData(0, 0, el.width, el.height).data;
      let count = 0,
        hash = 0;
      for (let y = 0; y < el.height; y++)
        for (let x = 0; x < el.width; x++) {
          if (
            Math.abs(x - el.width / 2) < el.width * 0.15 &&
            Math.abs(y - el.height / 2) < el.height * 0.15
          )
            continue;
          const i = (y * el.width + x) * 4;
          if (data[i + 3] > 0) count++;
          hash = (Math.imul(hash, 31) + data[i + 3]) | 0;
        }
      return [count, hash];
    });
  const branches = await outer();
  expect(branches[0]).toBeGreaterThan(100);
  const neighbour = page.locator(".arbor").nth(3);
  const image = () =>
    neighbour.evaluate((el: HTMLCanvasElement) => el.toDataURL());
  const still = await image();
  await link.hover();
  await expect.poll(snapshot).toBeLessThan(rest * 0.52);
  expect(await outer()).toEqual(branches);
  const box = (await link.boundingBox())!;
  await page.mouse.move(box.x - 28, box.y + box.height / 2);
  await expect(link).toHaveAttribute("data-active", "true");
  await expect.poll(snapshot).toBe(rest);
  await expect(link).toHaveAttribute("data-active", "true");
  await page.mouse.move(4, 4);
  await link.hover();
  await expect.poll(snapshot).toBeLessThan(rest * 0.52);
  await page.mouse.move(4, 4);
  await expect.poll(snapshot).toBe(rest);
  expect(await image()).toBe(still);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await link.hover();
  await page.waitForTimeout(500);
  expect(await snapshot()).toBe(rest);
});

test("travelling pulse, pause, overlay and return", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator(".mapLink").click();
  const cells = page.locator(".cell");
  await expect(cells).toHaveCount(data.lessons.length);
  for (const [i, l] of data.lessons.entries()) {
    await expect(cells.nth(i)).toHaveAttribute(
      "href",
      "/analysis/limits/" + l.id,
    );
    await expect(cells.nth(i)).toContainText(l.title.split("|")[0]);
  }
  const signal = page.locator(".signal");
  const position = () =>
    signal.evaluate((el: HTMLCanvasElement) => {
      const pixels = el
        .getContext("2d")!
        .getImageData(0, 0, el.width, el.height).data;
      let sx = 0,
        n = 0;
      for (let i = 3; i < pixels.length; i += 4)
        if (pixels[i] > 240) {
          sx += Math.floor(i / 4) % el.width;
          n++;
        }
      return n ? sx / n / el.width : 0;
    });
  await expect.poll(position).toBeGreaterThan(0.11);
  await expect.poll(position).toBeGreaterThan(0.26);
  await page.locator(".hold").click();
  const paused = await position();
  expect(paused).toBe(0);
  await expect(signal).toBeHidden();
  await page.waitForTimeout(300);
  expect(await position()).toBe(paused);
  await page.locator(".hold").click();
  await expect.poll(position).not.toBe(paused);
  await cells.nth(3).hover();
  await expect(cells.nth(3)).toHaveAttribute("data-active", "true");
  await cells.nth(3).click();
  await expect(page.locator(".sky")).toHaveAttribute("inert", "");
  await expect(page.locator("article h1")).toHaveText(
    "Предел последовательности",
  );
  await expect(page.locator(".sheet")).toHaveCSS("opacity", "1");
  const frozen = await position();
  await page.waitForTimeout(250);
  expect(await position()).toBe(frozen);
  await page.keyboard.press("Escape");
  await expect(cells.nth(3)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("article")).toBeVisible();
  await page.locator(".closeRow button").click();
  await page.getByText("Список", { exact: true }).click();
  await page.locator(".mapList button").last().click();
  await expect(page).toHaveURL("/analysis/limits/continuity");
  expect(errors).toEqual([]);
});
test.describe("mobile", () => {
  test.use({ hasTouch: true });
  test("touch and reduced motion", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/analysis/limits");
    await expect(page.locator(".signal")).toBeHidden();
    await page.locator(".burgerKey").tap();
    await page.getByText("UA", { exact: true }).click();
    await page.locator(".navigation .dismiss").tap();
    const cells = page.locator(".cell");
    for (const [i, l] of data.lessons.entries()) {
      await expect(cells.nth(i)).toContainText(l.title.split("|")[1]);
      await cells.nth(i).tap();
      await expect(page.locator("article h1")).toHaveText(
        l.title.split("|")[1],
      );
      await page.locator(".closeRow button").click();
      await expect(cells.nth(i)).toBeInViewport();
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(360);
  });
});
