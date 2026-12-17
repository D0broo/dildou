import { test, expect } from "@playwright/test";
test.use({
  channel: "chrome",
  baseURL: "http://localhost:5180",
  viewport: { width: 1366, height: 864 },
});

test("chapter arrow direction matches the rendered flight", async ({
  page,
}) => {
  await page.goto("/analysis/limits/function");
  await expect(page.locator("#boot")).toHaveCount(0, { timeout: 12000 });
  const move = async (forward: boolean) => {
    const arrow = page.locator(".chapterNav button");
    await (forward ? arrow.last() : arrow.first()).click();
    const distances = await page
      .locator(".chapterFlight")
      .evaluate(async (el: HTMLCanvasElement) => {
        const c = el.getContext("2d")!;
        const centers: number[] = [];
        while (el.isConnected) {
          const frame = c.getImageData(0, 0, el.width, el.height);
          let sum = 0,
            n = 0;
          for (let y = 0; y < frame.height; y += 10)
            for (let x = 0; x < frame.width; x += 10) {
              const i = (y * frame.width + x) * 4;
              if (
                frame.data[i + 3] > 92 &&
                frame.data[i] < 146 &&
                frame.data[i + 2] > frame.data[i] + 18
              ) {
                sum += x;
                n++;
              }
            }
          if (n > 45) centers.push(sum / n / frame.width);
          await new Promise(requestAnimationFrame);
        }
        return centers;
      });
    expect(distances.length).toBeGreaterThan(2);
    const shift = distances.at(-1)! - distances[0];
    expect(shift * (forward ? 1 : -1)).toBeGreaterThan(0.19);
  };
  await move(true);
  await expect(page.locator(".chapterNav [aria-current]")).toHaveText("02");
  await move(false);
  await expect(page.locator(".chapterNav [aria-current]")).toHaveText("01");
});

test("local voxel color leaves transparent pixels untouched and text remains selectable", async ({
  page,
}) => {
  await page.goto("/analysis/limits/function");
  await expect(page.locator("#boot")).toHaveCount(0, { timeout: 12000 });
  const el = page.locator(".anatomy");
  await expect(el).toBeVisible();
  await page.waitForTimeout(1250);
  const bounds = (await el.boundingBox())!;
  const x = 371,
    y = 185;
  await page.mouse.move(
    bounds.x + (x * bounds.width) / 1170,
    bounds.y + (y * bounds.height) / 428,
  );
  await expect(page.locator(".specimen")).toHaveCSS("cursor", "pointer");
  await page.waitForTimeout(160);
  expect(
    await el.evaluate(
      (node: HTMLCanvasElement, [x, y]) =>
        node
          .getContext("2d")!
          .getImageData((node.width * x) / 1170, (node.height * y) / 428, 1, 1)
          .data[3],
      [x, y],
    ),
  ).toBe(0);
  await page.locator(".pin1").click();
  await expect(page.locator(".lessonImpulse")).toHaveCount(0);
  const body = page.locator(".study section:visible p").first();
  const copy = await body.evaluate((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    const s = window.getSelection()!;
    s.removeAllRanges();
    s.addRange(range);
    return node.textContent;
  });
  await expect(page.locator(".selectionFx span").first()).toBeAttached();
  await expect(page.locator(".selectionFx")).toHaveCount(0);
  expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(
    copy,
  );
});

test("layers move in both views, navigation works with Ukrainian and keyboard search", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("#boot")).toHaveCount(0, { timeout: 12000 });
  const transform = () =>
    page.locator(".terrain").evaluate((el) => getComputedStyle(el).transform);
  const mountain = await transform();
  await expect.poll(transform).not.toEqual(mountain);
  await page.locator(".burgerKey").click();
  await page.getByText("UA", { exact: true }).click();
  await page.locator(".contentsBtn").click();
  const areas = page.locator(".disciplines button");
  await expect(areas).toHaveCount(3);
  await areas.filter({ hasText: "Функціональний аналіз" }).click();
  await expect(page.locator(".lessonRail .sub")).toHaveCount(2);
  await areas.filter({ hasText: "Лінійна алгебра" }).click();
  await expect(page.locator(".lessonRail .sub")).toHaveCount(4);
  await page.locator(".disciplines button").first().click();
  await page.locator(".topicRail .entry:visible").nth(1).click();
  await page.locator(".lessonRail .sub").first().click();
  await expect(page).toHaveURL("/analysis/limits/function");
  const white = await transform();
  await expect.poll(transform).not.toEqual(white);
  await expect(page.locator(".terrain")).toHaveCSS(
    "background-image",
    /gradient/,
  );
  await page.locator(".navbtn.search").click();
  await page.locator(".query input").press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/analysis/limits/sides");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".terrain")).toHaveCSS("animation-name", "none");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
});
