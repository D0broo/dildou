import { expect, test, type Page } from "@playwright/test";
import {
  examples,
  geometry,
  shapes,
  slice,
  start,
  type Point,
  type Shape,
  type Model,
} from "../src/lesson/surfaces/quadrics";

const lesson = "/algebra/curves/surfaces";
test.use({
  baseURL: "http://localhost:5180",
  channel: "chrome",
  reducedMotion: "reduce",
});

function error(m: Model, [x, y, z]: Point) {
  const X = (x / m.a) ** 2,
    Y = (y / m.b) ** 2,
    Z = (z / m.c) ** 2;
  return Math.abs(
    {
      ellipsoid: X + Y + Z - 1,
      waist: X + Y - Z - 1,
      shells: Z - X - Y - 1,
      cone: X + Y - Z,
      saddle: X - Y - z / m.c,
      cylinder: X + Y - 1,
      bowl: X + Y - z / m.c,
    }[m.kind],
  );
}
test("surface vertices and horizontal slices satisfy all seven equations", () => {
  for (const kind of Object.keys(shapes) as Shape[]) {
    for (const h of [-6, -2.1, -0.4, 0, 0.7, 2.1, 6]) {
      const m = { ...start, kind, h };
      const mesh = geometry(m, true);
      const section = mesh.lines.flat();
      expect(section.length === 0).toBe(slice(m).shape === "empty");
      expect(section.every((p) => p[2] === h)).toBeTruthy();
      expect(
        Math.max(
          ...mesh.sheets
            .flat(2)
            .concat(section)
            .map((p) => error(m, p)),
        ),
      ).toBeLessThan(1e-9);
    }
  }
  expect(slice(examples[0])).toMatchObject({ shape: "circle", rx: 4, ry: 4 });
  expect(slice(examples[1]).rx).toBeCloseTo(2 * Math.sqrt(3));
  expect(slice(examples[1]).ry).toBeCloseTo(Math.sqrt(3));
  expect(slice(examples[2]).shape).toBe("empty");
  for (const h of [2, -2])
    expect(slice({ ...examples[2], h }).shape).toBe("point");
});

// Ignore the animated controls above the canvas and small differences
// in edge smoothing between accelerated and software canvas rendering.
async function sample(page: Page) {
  return page
    .locator(".quadCanvas")
    .evaluate(async (canvas: HTMLCanvasElement) => {
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      const thumb = document.createElement("canvas");
      thumb.width = thumb.height = 64;
      const ctx = thumb.getContext("2d")!;
      ctx.drawImage(canvas, 0, 0, 64, 64);
      return Array.from(ctx.getImageData(0, 0, 64, 64).data);
    });
}
async function delta(page: Page, reference: number[]) {
  const pixels = await sample(page);
  return (
    pixels.reduce((sum, x, i) => sum + Math.abs(x - reference[i]), 0) /
    pixels.length
  );
}

test("3D lesson rotates and changes scale, equation, language and section", async ({
  page: p,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(lesson);
  await p.locator("#boot").waitFor({ state: "detached" });
  await p.locator(".lessonTitle .showSurface").click();
  const canvas = p.locator(".quadCanvas");
  await expect(canvas).toBeVisible();
  const r = (await canvas.boundingBox())!;
  const x = r.x + r.width / 2,
    y = r.y + r.height / 2;
  const first = await sample(p);
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.mouse.move(x + 124, y - 46, { steps: 6 });
  await p.mouse.up();
  expect(await delta(p, first)).toBeGreaterThan(2);
  await p.locator(".viewTools button").nth(2).click();
  expect(await delta(p, first)).toBeLessThan(1.5);
  await canvas.focus();
  await p.keyboard.press("ArrowRight");
  expect(await delta(p, first)).toBeGreaterThan(2);
  await p.locator(".viewTools button").nth(1).click();
  const rotated = await sample(p);
  await p.locator(".viewTools button").nth(3).click();
  expect(await delta(p, rotated)).toBeGreaterThan(2);
  await p.locator(".quadExamples button").first().click();
  await expect(p.locator(".sliceReadout")).toContainText("Радиус = 4");
  const sphere = await sample(p);
  await p.locator("#range-a").fill("4");
  expect(await delta(p, sphere)).toBeGreaterThan(2);
  await expect(p.locator(".quadTitle span")).toHaveText("Эллипсоид");
  await expect(p.locator(".quadFormula annotation")).toContainText("4^2");
  await p.locator(".quadLang button[lang=uk]").click();
  await expect(p.locator(".sliceReadout")).toContainText("Еліпс");
  const h = p.locator('[data-variable="h"] input[type=number]');
  await h.fill("-5");
  await h.press("Enter");
  await expect(p.locator(".sliceReadout")).toContainText("Точка");
  await p.locator("#range-h").fill("6");
  await expect(p.locator(".sliceReadout")).toContainText("Перерізу немає");
  await p.locator(".quadToggle").click();
  await expect(p.locator("#range-h")).toHaveCount(0);
  await p.locator(".quadControlHead button").click();
  await expect(p.locator("#range-h")).toHaveValue("0.8");
  await p.locator(".quadTitle select").selectOption("saddle");
  await p.locator("#range-h").fill("0");
  await expect(p.locator(".sliceReadout")).toContainText("Дві прямі");
  await p.locator(".quadTypes button").last().click();
  await expect(p.locator("#range-c")).toHaveCount(0);
  await p.keyboard.press("Escape");
  await expect(p.locator("dialog")).not.toBeVisible();
  await expect(p).toHaveURL(lesson);
  await p.locator(".pin2").click();
  await p.locator(".exampleTabs button").last().click();
  await p.locator(".walk .primary").click();
  await p.locator(".walk .showSurface").click();
  await expect(p.locator(".quadTitle select")).toHaveValue("shells");
  await expect(p.locator(".sliceReadout")).toContainText("Перерізу немає");
  await p.locator(".quadHead .dismiss").click();
  await expect(p.locator(".walk .hint")).toBeVisible();
  expect(errors).toEqual([]);
});

test("direct link, touch rotation, examples and responsive controls", async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  try {
    await page.goto("http://localhost:5180" + lesson + "#3d");
    await page.locator("#boot").waitFor({ state: "detached" });
    const canvas = page.locator(".quadCanvas");
    await expect(canvas).toBeVisible();
    const r = (await canvas.boundingBox())!,
      x = r.x + r.width / 2,
      y = r.y + r.height / 2;
    const before = await sample(page);
    const session = await page.context().newCDPSession(page);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    // Slow the finger before lifting. Chrome treats an instantaneous
    // one-frame swipe as a fling and consumes the next tap to stop it.
    for (let step = 1; step <= 10; step++) {
      const t = 1 - (1 - step / 10) ** 2;
      await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x + 70 * t, y: y + 38 * t }],
      });
    }
    await page.waitForTimeout(125);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    expect(await delta(page, before)).toBeGreaterThan(2);
    await page.locator(".quadTypes button").nth(3).tap();
    await expect(page.locator(".quadTitle select")).toHaveValue("cone");
    await page.locator(".quadExamples button").nth(1).scrollIntoViewIfNeeded();
    await page.locator(".quadExamples button").nth(1).tap();
    await expect(page.locator(".sliceReadout")).toContainText("3.464");
    for (const [width, height] of [
      [320, 568],
      [360, 740],
      [740, 360],
      [1024, 768],
      [1920, 1080],
    ]) {
      await page.setViewportSize({ width, height });
      expect(
        await page.evaluate(() =>
          [
            ...document.querySelectorAll(
              "dialog,.quadStage,.quadControls,.quadFormula",
            ),
          ].every((el) => el.scrollWidth <= el.clientWidth + 1),
        ),
      ).toBeTruthy();
    }
    await page.locator(".quadHead .dismiss").tap();
    await expect(page).toHaveURL("http://localhost:5180" + lesson);
  } finally {
    await page.close();
  }
});
