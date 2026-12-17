import { test, expect } from "@playwright/test";
import { labs } from "../src/lesson/labs";

test.use({ channel: "chrome", baseURL: "http://localhost:5180" });

test("the worked examples agree with the two interactive coordinate systems", () => {
  const ellipse = labs["conic-reduction"];
  expect(ellipse.build([0, 0, 0]).result).toContain("+6UV");
  expect(ellipse.build([45, 0, 0]).result).not.toContain("UV");
  expect(ellipse.build([45, 1, 1]).result).toBe(
    "\\frac{U^2}{2}+\\frac{V^2}{8}=1",
  );
  expect(ellipse.build([-45, 1, 1]).result).toBe(
    "\\frac{U^2}{8}+\\frac{V^2}{2}=1",
  );
  for (const q of [-4, 0, 2, 4]) {
    const h = 1;
    for (const s of [-5, 0, 5]) {
      const quadric = labs["principal-axes"].build([q, h, s]);
      expect(quadric.result).toBe(6 + q + "U^2+" + (6 - q) + "V^2-2W^2=" + s);
      const w = 2,
        r = Math.sqrt(s + 2 * w * w);
      const u = (0.6 * r) / Math.sqrt(6 + q),
        v = (0.8 * r) / Math.sqrt(6 - q);
      const x = (u + v) / Math.SQRT2 - 1,
        y = w - h,
        z = (u - v) / Math.SQRT2 + 1;
      expect(
        6 * x * x -
          2 * y * y +
          6 * z * z +
          2 * q * x * z +
          (12 - 2 * q) * (x - z) -
          4 * h * y +
          12 -
          2 * q -
          2 * h * h -
          s,
      ).toBeCloseTo(0, 9);
    }
  }
});

test("switching motion off clears the signal and preserves the last intensity", async ({
  page,
}) => {
  await page.goto("/algebra/eigen");
  await expect(page.locator("#boot")).toHaveCount(0);
  const signal = page.locator(".signal");
  const hasPulse = () =>
    signal.evaluate((canvas: HTMLCanvasElement) =>
      canvas
        .getContext("2d")!
        .getImageData(0, 0, canvas.width, canvas.height)
        .data.some((v) => v > 0),
    );
  await expect.poll(hasPulse).toBe(true);
  const settings = page.locator(".preferencesKey");
  const switchMotion = page.getByRole("switch", { name: "Анимации" });
  await settings.click();
  await page.locator("#intensity").fill("35");
  await switchMotion.click();
  await expect(page.locator("#intensity")).toHaveValue("0");
  await page.keyboard.press("Escape");
  await expect.poll(hasPulse).toBe(false);
  await expect(signal).toBeHidden();
  await expect(page.locator(".hold")).toHaveCount(0);
  await expect(page.locator(".air")).toBeHidden();
  await expect(page.locator(".arbor").first()).toHaveCSS(
    "animation-name",
    "none",
  );
  await page.reload();
  await expect(page.locator("#boot")).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  await settings.click();
  await switchMotion.click();
  await expect(page.locator("#intensity")).toHaveValue("35");
  await page.keyboard.press("Escape");
  await expect.poll(hasPulse).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(hasPulse).toBe(false);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect.poll(hasPulse).toBe(true);
});

test("both third lessons have working examples, references, practice and labs on a phone", async ({
  page,
}) => {
  test.setTimeout(55000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => localStorage.setItem("language", "uk"));
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const [topic, id, spread] of [
    ["curves", "conic-reduction", 58],
    ["eigen", "principal-axes", 57],
  ] as const) {
    await page.goto("/algebra/" + topic);
    await expect(page.locator("#boot")).toHaveCount(0);
    await expect(page.locator(".cell")).toHaveCount(3);
    await page.locator(".cell").last().click();
    await expect(page).toHaveURL("/algebra/" + topic + "/" + id);
    await page.locator(".pin1").click();
    await expect(page.locator(".study .concept")).toBeVisible();
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [844, 390],
      [768, 1024],
      [1024, 640],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height });
      await expect
        .poll(
          () =>
            page.evaluate(() => {
              const study = document.querySelector(".study")!,
                bar = document.querySelector(".mast")!;
              return (
                document.documentElement.scrollWidth === innerWidth &&
                bar.scrollWidth <= bar.clientWidth + 1 &&
                study.scrollWidth <= study.clientWidth + 1 &&
                study.clientHeight >= Math.min(innerHeight * 0.46, 275)
              );
            }),
          { message: id + " " + width },
        )
        .toBeTruthy();
    }
    await page.setViewportSize({ width: 360, height: 760 });
    await page
      .locator(".readingLink:visible")
      .filter({ hasText: "Дубовик" })
      .last()
      .click();
    await expect(
      page.locator('.pdfPaper[data-page="' + spread + '"] canvas'),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await page.locator(".pin2").click();
    const tabs = page.locator(".exampleTabs button");
    for (let i = 0; i < 3; i++) {
      await tabs.nth(i).click();
      const next = page.locator(".walk .primary");
      for (let j = 0; j < 9 && (await next.count()); j++) await next.click();
      await expect(page.locator(".walk .result")).toBeVisible();
    }
    await page.locator(".pin3").click();
    await expect(page.locator(".practice")).toHaveCount(6);
    for (const solution of await page.locator(".practice summary").all())
      await solution.click();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await page.locator(".lessonTitle .showSurface").click();
    await page.locator(".labPresets button").last().click();
    await expect(page.locator(".labResult")).toContainText(
      topic === "curves" ? "Канонічний" : "Двопорожнинний",
    );
    await page.locator(".quadLang [lang=ru]").click();
    await expect(page.locator(".labResult")).toContainText(
      topic === "curves" ? "Канонический" : "Двуполостный",
    );
    await page.keyboard.press("Escape");
    await expect(page.locator(".practice details[open]")).toHaveCount(6);
  }
  expect(errors).toEqual([]);
});
