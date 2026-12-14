import { test, expect } from "@playwright/test";

test.use({
  channel: "chrome",
  baseURL: "http://localhost:5180",
  launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] },
  reducedMotion: "reduce",
});

test("the lesson scrolls without moving the neuron or the document", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 820 });
  await page.goto("/analysis/limits/function");
  await expect(page.locator("#boot")).toHaveCount(0);
  await page.locator(".pin1").click();
  const study = page.locator(".study");
  const position = () => study.evaluate((el) => el.scrollTop);
  const fixed = () =>
    page.evaluate(() => [
      window.scrollY,
      ...["header", ".lessonTitle", ".bio", ".anatomy"].map(
        (sel) => document.querySelector(sel)!.getBoundingClientRect().top,
      ),
    ]);
  const before = await fixed();
  expect(before[0]).toBe(0);
  await expect(study).toHaveCSS("overscroll-behavior-y", "contain");
  expect(
    await study.evaluate(
      (el) => getComputedStyle(el, "::-webkit-scrollbar").width,
    ),
  ).toBe("14px");
  await study.hover();
  await page.mouse.wheel(0, 500);
  await expect.poll(position).toBeGreaterThan(200);
  expect(await fixed()).toEqual(before);
  await study.evaluate((el) => (el.scrollTop = el.scrollHeight));
  await page.mouse.wheel(0, 800);
  await expect.poll(fixed).toEqual(before);
  await page.locator(".pin2").click();
  await expect.poll(position).toBe(0);
  await page.locator(".pin1").click();
  await study.focus();
  await page.keyboard.press("PageDown");
  await expect.poll(position).toBeGreaterThan(0);
  await page.locator(".contentsBtn").click();
  const still = await position();
  await page.keyboard.press("Escape");
  expect(await position()).toBe(still);
  expect(await fixed()).toEqual(before);
});

test("scroll the vertical map and return to the same visible lesson", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await page.goto("/analysis/limits");
  await expect(page.locator("#boot")).toHaveCount(0);
  const area = page.locator(".mapScroll");
  const controls = page.locator(".graphTop");
  const before = await controls.boundingBox();
  await page.mouse.move(182, 516);
  await page.mouse.wheel(0, 1400);
  await expect
    .poll(() => area.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(100);
  expect(await controls.boundingBox()).toEqual(before);
  const lesson = page.locator(".cell").last();
  await expect(lesson).toBeInViewport();
  await lesson.click();
  await page.locator(".pin1").click();
  await page
    .locator(".study")
    .evaluate((el) => (el.scrollTop = el.scrollHeight));
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.locator(".closeRow button").click();
  await expect(lesson).toBeFocused();
  await expect(lesson).toBeInViewport();
  expect(await controls.boundingBox()).toEqual(before);
  await page.locator(".switch button").last().click();
  await expect(page.locator(".mapList button").first()).toBeInViewport();
  expect(await page.evaluate(() => scrollY)).toBe(0);
});
