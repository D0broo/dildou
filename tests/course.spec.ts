import { expect, test } from "@playwright/test";

test.use({
  channel: "chrome",
  baseURL: "http://localhost:5180",
  reducedMotion: "reduce",
});

test("rank keeps separate example steps through language and practice changes", async ({
  page,
}) => {
  await page.goto("/algebra/matrices/rank");
  await page.locator("#boot").waitFor({ state: "detached" });
  await page.locator(".pin1").click();
  await expect(page.locator(".caution p")).toContainText("ступенчатому виду");
  await page.getByText("Проверка ненулевым минором").click();
  await expect(page.locator(".study details[open] p")).toContainText("минор");
  await page.locator(".readingLink:visible").first().click();
  await expect(page.locator('.pdfPaper[data-page="14"] canvas')).toBeVisible({
    timeout: 12000,
  });
  await expect(page.locator(".nowReading")).toContainText("Ранг матрицы");
  await page.keyboard.press("Escape");
  await page.locator(".pin2").click();
  const tabs = page.locator(".exampleTabs button");
  const next = page.locator(".walk .primary");
  const steps = page.locator(".walk .step");
  await expect(tabs).toHaveCount(3);
  await tabs.nth(1).click();
  await next.click();
  await next.click();
  await expect(steps).toHaveCount(1);
  await tabs.nth(2).click();
  await expect(steps).toHaveCount(0);
  await page.getByText("UA", { exact: true }).click();
  await tabs.nth(1).click();
  await expect(steps).toHaveCount(1);
  await expect(steps).toContainText("Усуваємо залежний рядок");
  await next.click();
  await next.click();
  await expect(page.locator(".walk .result")).toContainText("Відповідь");
  await page.locator(".pin3").click();
  await expect(page.locator(".practice")).toHaveCount(5);
  await expect(
    page
      .locator(".readingLink:visible")
      .filter({ hasText: "1.2 · Ранг матриці" }),
  ).toHaveCount(1);
  await page.locator(".practice summary").last().click();
  await expect(page.locator(".practice details[open] p")).toContainText(
    "перестановки",
  );
  await page.locator(".pin2").click();
  await expect(page.locator(".walk .result")).toBeVisible();
  await tabs.first().click();
  await expect(steps).toHaveCount(0);
});

test("L'Hopital opens the relevant lecture and workbook pages", async ({
  page,
}) => {
  await page.goto("/analysis/derivatives/hospital");
  await page.locator("#boot").waitFor({ state: "detached" });
  await page.locator(".pin1").click();
  const open = page.locator(".readingLink:visible").first();
  await open.click();
  await expect(page.locator('.pdfPaper[data-page="28"] canvas')).toBeVisible({
    timeout: 12000,
  });
  await expect(page.locator(".nowReading")).toContainText("Правило Лопиталя");
  await page.keyboard.press("Escape");
  await page.locator(".pin2").click();
  await open.click();
  await expect(page.locator('.pdfPaper[data-page="134"] canvas')).toBeVisible({
    timeout: 12000,
  });
  await expect(page.locator(".bookPicker select")).toHaveValue("calculus");
});
