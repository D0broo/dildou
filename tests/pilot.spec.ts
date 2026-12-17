import { test, expect } from "@playwright/test";
import data from "../content/analysis/limits/topic.json" with { type: "json" };
test.describe.configure({ mode: "parallel" });
test.use({ channel: "chrome", baseURL: "http://localhost:5180" });
for (const width of [360, 1366]) {
  test("Lessons " + width, async ({ page: p }) => {
    test.setTimeout(90000);
    p.setDefaultTimeout(3500);
    const errors: string[] = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.setViewportSize({ width, height: 850 });
    const chooseLanguage = async (language: string) => {
      if (width === 360) await p.locator(".burgerKey").click();
      await p.getByText(language, { exact: true }).click();
      if (width === 360) await p.locator(".navigation .dismiss").click();
    };
    await p.emulateMedia({
      reducedMotion: width === 360 ? "reduce" : "no-preference",
    });
    await p.goto("/");
    await expect(p.locator("#boot")).toHaveCount(0, { timeout: 12000 });
    await p.locator(".mapLink").click();
    await expect(p.locator(".cell")).toHaveCount(data.lessons.length);
    await p.getByText("Список", { exact: true }).click();
    await expect(p.locator(".mapList button")).toHaveCount(data.lessons.length);
    await p.locator(".brand").click();
    await p.locator(".dock .primary").click();
    await expect(p.locator("article")).toBeVisible();
    await expect(p.locator(".anatomy")).toBeVisible();
    await expect(p.locator(".study")).toBeHidden();
    await p.locator(".pin1").click();
    await p.locator("input[type=range]").fill("2");
    await expect(p.locator("figure rect").first()).toHaveAttribute(
      "height",
      "128",
    );
    await p.locator(".expandBio").click();
    for (const [i, l] of data.lessons.entries()) {
      await expect(p).toHaveURL("/analysis/limits/" + l.id);
      await expect(p.locator("article h1")).toHaveText(l.title.split("|")[0]);
      await expect(p.locator(".heading")).toHaveCount(4);
      await expect(p.locator(".study")).toBeHidden();
      await expect(p.locator(".pin")).toHaveCount(4);
      for (let j = 0; j < 2; j++) {
        await p.locator(".pin" + j).click();
        await expect(p.locator("#part" + j)).toBeVisible();
        for (const s of await p.locator("summary:visible").all())
          await s.click();
      }
      await p.locator(".advance").click();
      await expect(p.locator("#part2")).toBeVisible();
      await expect(p.locator(".step,.result,.hint")).toHaveCount(0);
      await p.locator(".walk .primary").click();
      await expect(p.locator(".hint")).toBeVisible();
      for (let j = 0; j < l.steps.length; j++) {
        await p.locator(".walk .primary").click();
        await expect(p.locator(".step")).toHaveCount(j + 1);
        await expect(p.locator(".result")).toHaveCount(0);
      }
      await chooseLanguage("UA");
      await expect(p.locator(".step")).toHaveCount(l.steps.length);
      await expect(p.locator("article h1")).toHaveText(l.title.split("|")[1]);
      await p.locator(".walk .primary").click();
      await expect(p.locator(".result")).toBeVisible();
      for (const s of await p.locator("summary:visible").all()) await s.click();
      await p.locator(".pin3").click();
      await expect(p.locator("#part3")).toBeVisible();
      for (const s of await p.locator("summary:visible").all()) await s.click();
      await p.locator(".pin2").click();
      await expect(p.locator(".result")).toBeVisible();
      await p.locator(".pin3").click();
      await expect(p.locator(".practice details[open]")).toHaveCount(
        l.practice.length,
      );
      await expect(p.locator(".katex-error")).toHaveCount(0);
      for (const language of ["uk", "ru"]) {
        if (language === "ru") await chooseLanguage("RU");
        expect(
          await p.evaluate(() => document.documentElement.scrollWidth),
        ).toBe(width);
      }
      await p.locator(".advance").click();
    }
    await expect(p).toHaveURL("/analysis/limits");
    await p.getByLabel("Назад").click();
    await expect(p).toHaveURL("/analysis");
    await p.getByLabel("Назад").click();
    await expect(p).toHaveURL("/");
    if (width === 360) await p.locator(".burgerKey").click();
    await p.getByLabel("Оглавление").click();
    await expect(p.locator("dialog .entry")).toHaveCount(16);
    await p.keyboard.press("Escape");
    await p.keyboard.press("Control+k");
    await p.locator("dialog input").fill("sin x / x");
    await p.keyboard.press("Enter");
    await expect(p).toHaveURL("/analysis/limits/standard");
    await chooseLanguage("UA");
    await p.reload();
    await expect(p.locator("article h1")).toHaveText("Визначні границі");
    await p.locator(".pin0").click();
    await p.locator("article .link").click();
    await expect(p).toHaveURL("/analysis/limits/sequences");
    await p.goBack();
    await expect(p.locator("article h1")).toHaveText("Визначні границі");
    expect(errors).toEqual([]);
  });
}
