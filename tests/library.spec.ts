import { test, expect, type Page } from "@playwright/test";

test.use({
  channel: "chrome",
  baseURL: "http://localhost:5180",
  reducedMotion: "reduce",
});
async function printed(page: Page, number: number) {
  const canvas = page.locator('.pdfPaper[data-page="' + number + '"] canvas');
  await expect(canvas).toBeVisible({ timeout: 12000 });
  expect(
    await canvas.evaluate((el: HTMLCanvasElement) => {
      const sample = document.createElement("canvas");
      sample.width = sample.height = 150;
      const ctx = sample.getContext("2d")!;
      ctx.drawImage(el, 0, 0, 150, 150);
      return ctx
        .getImageData(0, 0, 150, 150)
        .data.filter((x, i) => i % 4 === 0 && x < 220).length;
    }),
  ).toBeGreaterThan(15);
}
test("a lesson opens original exercises, solutions and the scanned spread on demand", async ({
  page,
}) => {
  const errors: string[] = [],
    requests: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.url().endsWith(".pdf")) requests.push(r.url());
  });
  await page.goto("/analysis/limits/sequences");
  await page.locator("#boot").waitFor({ state: "detached" });
  await page.getByText("UA", { exact: true }).click();
  await page.locator(".pin3").click();
  const links = page.locator(".readingLink:visible");
  expect(requests).toHaveLength(0);
  await links.first().click();
  await printed(page, 90);
  await expect(page.locator(".bookPicker select")).toHaveValue("calculus");
  await page.keyboard.press("ArrowRight");
  await printed(page, 91);
  const w = await page.locator(".pdfPaper").evaluate((el) => el.clientWidth);
  await page.getByLabel("Збільшити", { exact: true }).click();
  await expect
    .poll(() => page.locator(".pdfPaper").evaluate((el) => el.clientWidth))
    .toBeGreaterThan(w);
  await page.keyboard.press("Escape");
  await expect(page.locator("#part3")).toBeVisible();
  await links.nth(1).click();
  await printed(page, 92);
  await expect(page.locator(".nowReading")).toContainText("Відповіді · 02");
  await page.keyboard.press("Escape");
  await links.filter({ hasText: "4.3" }).click();
  await printed(page, 66);
  await expect(page.locator(".nowReading")).toContainText("130–131");
  await page.locator(".closeBook").click();
  await links.last().click();
  await printed(page, 202);
  await expect(page.locator(".originalPdf")).toHaveAttribute(
    "href",
    "/sources/problems.pdf#page=202",
  );
  await page.keyboard.press("Escape");
  await page.locator(".pin1").click();
  await links.first().click();
  await printed(page, 14);
  expect(errors).toEqual([]);
});
test("mobile library and chapter search, both subjects and languages", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/algebra/matrices");
  await page.locator("#boot").waitFor({ state: "detached" });
  await page.locator(".graphTop .materialKey").click();
  await printed(page, 4);
  await expect(page.locator(".bookPicker option")).toHaveCount(6);
  await page.locator(".bookPicker select").selectOption("geometry");
  await page.locator(".tocToggle").click();
  await page.locator(".bookFilter input").fill("определители");
  await page.locator(".bookTasks button").first().click();
  await printed(page, 77);
  await page.locator(".pageTools input").fill("180");
  await page.locator(".pageTools input").press("Enter");
  await printed(page, 180);
  await expect(page.getByLabel("Следующая страница")).toBeDisabled();
  expect(
    await page
      .locator(".shelf")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBeTruthy();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+k");
  await page.locator(".query input").fill("ряди Фур’є");
  await page.keyboard.press("Enter");
  await printed(page, 155);
  await expect(page.locator(".nowReading")).toContainText("Ряды Фурье");
});
