import { expect, test } from "@playwright/test";

test.use({
  baseURL: "http://localhost:5180",
  channel: "chrome",
  reducedMotion: "reduce",
  launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] },
});

for (const section of ["algebra", "analysis", "functional"]) {
  test(`${section} fits the heading, globe and both languages without collisions`, async ({
    page,
  }) => {
    test.setTimeout(45000);
    await page.goto("/" + section);
    await page.locator("#boot").waitFor({ state: "detached" });
    await page.evaluate(() => document.fonts.ready);
    const topics = page.locator(".piece");
    await expect(topics).toHaveCount(
      section === "algebra" ? 7 : section === "functional" ? 5 : 4,
    );
    for (const lang of ["uk", "ru"]) {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.locator("button[lang=" + lang + "]").click();
      for (const [width, height] of [
        [2203, 1273],
        [2560, 1273],
        [1920, 1080],
        [1366, 768],
        [1280, 640],
        [1024, 768],
        [961, 800],
        [960, 740],
        [768, 1024],
        [844, 390],
        [390, 844],
        [320, 568],
      ]) {
        await page.setViewportSize({ width, height });
        const issues = await page.evaluate(() => {
          const main = document.querySelector("main")!;
          main.scrollTop = 0;
          const errors: string[] = [];
          const heading = document
            .querySelector(".scopeTitle")!
            .getBoundingClientRect();
          const globe = document.querySelector(".orb")!.getBoundingClientRect();
          const tools = document
            .querySelector(".spinTools")!
            .getBoundingClientRect();
          const buttons = [
            ...document.querySelectorAll<HTMLButtonElement>(".piece"),
          ];
          const rects = buttons.map((el) => el.getBoundingClientRect());
          if (main.scrollWidth > main.clientWidth)
            errors.push("horizontal scroll");
          if (
            heading.bottom > globe.top ||
            heading.top < main.getBoundingClientRect().top
          )
            errors.push("heading");
          if (innerWidth > 960 && main.scrollHeight > main.clientHeight + 1)
            errors.push(
              "desktop overflow by " + (main.scrollHeight - main.clientHeight),
            );
          for (const [i, r] of rects.entries()) {
            if (r.top < heading.bottom + 6) errors.push("heading touches " + i);
            for (const other of [globe, tools, ...rects.slice(i + 1)]) {
              if (
                r.left < other.right &&
                r.right > other.left &&
                r.top < other.bottom &&
                r.bottom > other.top
              )
                errors.push("overlap " + i);
            }
            const title = buttons[i].querySelector("strong")!;
            if (
              title.scrollWidth > title.clientWidth + 1 ||
              title.scrollHeight > title.clientHeight + 1
            )
              errors.push("clipped title " + i);
          }
          return errors;
        });
        expect(issues, lang + " " + width + "×" + height).toEqual([]);
      }
    }
    await topics.last().click();
    await expect(page.locator(".cell").first()).toBeVisible();
  });
}
