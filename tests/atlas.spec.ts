import { expect, test } from "@playwright/test";
test.use({
  baseURL: "http://localhost:5180",
  channel: "chrome",
  launchOptions: { args: ["--enable-unsafe-swiftshader"] },
});
test("both hemispheres, drag and reset, flight into the graph", async ({
  page: p,
}) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.goto("/");
  await expect(p.locator("#boot")).toHaveCount(0, { timeout: 12000 });
  const canvas = p.locator(".rendered canvas");
  await expect(canvas).toBeVisible({ timeout: 12000 });
  const b = (await canvas.boundingBox())!;
  const x = b.x + b.width * 0.33,
    y = b.y + b.height * 0.5;
  await p.mouse.move(x, y);
  await expect(p.locator(".zone0")).toHaveAttribute("data-lit", "true");
  await p.mouse.down();
  await p.mouse.move(x + 130, y + 30, { steps: 6 });
  await p.mouse.up();
  await expect(p).toHaveURL("/");
  await p.locator(".reset").click();
  await expect(canvas).toBeVisible({ timeout: 8000 });
  await p.mouse.move(b.x + b.width * 0.67, y);
  await expect(p.locator(".zone1")).toHaveAttribute("data-lit", "true");
  await p.mouse.click(b.x + b.width * 0.67, y);
  await expect(p.locator(".hemispherePulse")).toHaveCount(1);
  await expect(p).toHaveURL("/algebra");
  await expect(p.locator(".piece:enabled")).toHaveCount(7);
  await p.getByLabel("Назад").click();
  await p.mouse.click(x, y);
  await expect(p).toHaveURL("/analysis");
  await expect(p.locator(".piece")).toHaveCount(4);
  await p.locator(".piece:enabled").nth(1).click();
  await expect(p.locator(".cell")).toHaveCount(7);
  expect(errors).toEqual([]);
});
test.describe("mobile", () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 720 } });
  test("lightweight home still opens the topic", async ({ page: p }) => {
    await p.goto("/");
    await expect(p.locator("#boot")).toHaveCount(0, { timeout: 12000 });
    await expect(p.locator(".sculpture img")).toBeVisible();
    await expect(p.locator(".sculpture canvas")).toHaveCount(0);
    await p.locator(".touchBrain button").first().tap();
    await p.locator(".piece:enabled").nth(1).tap();
    await expect(p.locator(".cell")).toHaveCount(7);
  });
});
