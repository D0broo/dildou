import { test, expect } from "@playwright/test";
test.use({ channel: "chrome", baseURL: "http://localhost:5180" });

test("liquid responds locally, keeps the upper edge fixed and settles", async ({
  page,
}) => {
  await page.goto("/analysis/limits");
  await expect(page.locator("#boot")).toHaveCount(0);
  const key = page.locator(".navbtn.search"),
    other = page.locator(".contentsBtn");
  const pool = key.locator(".liquidSkin .water");
  const side = other.locator(".liquidSkin .water");
  const face = key.locator(".liquidSkin path").first();
  await expect(face).toHaveCSS("stroke", "none");
  await expect(page.locator(".brand svg")).toHaveCSS("filter", "none");
  await expect(page.locator(".graphTop h1")).toHaveCSS("text-shadow", "none");
  const original = await pool.getAttribute("d");
  const still = await side.getAttribute("d");
  const top = (await face.getAttribute("d"))!.split("Q")[0];
  const box = (await key.boundingBox())!;
  await key.hover({ position: { x: 26, y: 18 } });
  await expect.poll(() => pool.getAttribute("d")).not.toBe(original);
  await expect(face).toHaveCSS("stroke", "none");
  const left = await pool.getAttribute("d");
  await page.mouse.move(box.x + box.width - 22, box.y + 13, { steps: 10 });
  await expect.poll(() => pool.getAttribute("d")).not.toBe(left);
  await expect
    .poll(async () =>
      Number(await key.locator("radialGradient").getAttribute("cx")),
    )
    .toBeGreaterThan(0.7);
  expect((await face.getAttribute("d"))!.split("Q")[0]).toBe(top);
  await page.mouse.down();
  expect(await key.boundingBox()).toEqual(box);
  await page.mouse.move(7, 300);
  await page.mouse.up();
  await expect.poll(() => pool.getAttribute("d")).toBe(original);
  expect(await side.getAttribute("d")).toBe(still);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await key.hover();
  await page.waitForTimeout(120);
  expect(await pool.getAttribute("d")).toBe(original);
  await page.mouse.move(7, 300);
  await page.keyboard.press("Tab");
  await key.focus();
  await expect(key).toHaveCSS("outline-color", "rgb(51, 71, 83)");
  await expect(key).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Enter");
  await expect(page.locator(".query input")).toBeFocused();
});
test("liquid buttons keep touch navigation usable on small screens", async ({
  browser,
}) => {
  const page = await browser.newPage({
    baseURL: "http://localhost:5180",
    hasTouch: true,
    viewport: { width: 320, height: 710 },
  });
  await page.goto("/analysis/limits/function");
  await expect(page.locator("#boot")).toHaveCount(0);
  await page.locator(".burgerKey").tap();
  await page.locator(".contentsBtn").tap();
  const close = page.locator("dialog .dismiss");
  await expect(close).toBeInViewport();
  expect((await close.boundingBox())!.width).toBeGreaterThanOrEqual(36);
  await close.tap();
  await page.locator(".pin2").tap();
  await expect(page.locator("#part2")).toBeVisible();
  await page.locator(".walk .primary").tap();
  await expect(page.locator(".walk .hint")).toBeVisible();
  await page.locator(".burgerKey").tap();
  await page.getByText("UA", { exact: true }).tap();
  await close.tap();
  await expect(page.locator(".pin2")).toContainText("Розбір задачі");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.close();
});
test("selected keys and lesson rows match both logo colours", async ({
  page,
}) => {
  await page.goto("/analysis/limits");
  await expect(page.locator("#boot")).toHaveCount(0);
  const colour = (selector: string) =>
    page.locator(selector).evaluate((el) => getComputedStyle(el).color);
  const accent = await colour(".brand svg");
  const ink = await colour(".brand");
  const selected = page.locator('.liquidKey[aria-pressed="true"]');
  async function checkKeys() {
    for (const key of await selected.all()) {
      await expect(key.locator(".liquidSkin path").first()).toHaveCSS(
        "fill",
        accent,
      );
      await expect(key).toHaveCSS("color", "rgb(255, 255, 255)");
    }
  }
  await expect(selected).toHaveCount(2);
  await checkKeys();
  await page.locator(".hold").click();
  await expect(selected).toHaveCount(3);
  await checkKeys();
  await page.locator(".lang button").last().click();
  await page.locator(".switch button").last().click();
  await expect(selected).toHaveCount(2);
  await checkKeys();
  const row = page.locator(".mapList button").first();
  await row.hover();
  await expect(row).toHaveCSS("background-color", accent);
  await expect(row.locator("small")).toHaveCSS("background-color", ink);
  await expect(row.locator("svg")).toHaveCSS("color", "rgb(255, 255, 255)");
  await page.mouse.move(0, 0);
  await row.focus();
  await page.keyboard.press("Tab");
  await expect(page.locator(".mapList button").nth(1)).toHaveCSS(
    "background-color",
    accent,
  );
});
