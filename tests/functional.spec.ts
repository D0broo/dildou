import { expect, test } from "@playwright/test";
import { functionalExercise } from "../src/sources/books";
import { labs } from "../src/lesson/labs";

test.use({
  channel: "chrome",
  baseURL: "http://localhost:5180",
  launchOptions: { args: ["--enable-unsafe-swiftshader"] },
});

test("all 358 exercise numbers locate the original pages", () => {
  let previous = 6;
  for (let i = 1; i <= 358; i++) {
    const result = functionalExercise("№ " + i)!;
    expect(result.number).toBe(i);
    expect([previous, previous + 1]).toContain(result.page);
    previous = result.page;
  }
  expect(previous).toBe(64);
  expect(functionalExercise("#97")?.page).toBe(19);
  expect(functionalExercise("вправа 260")?.page).toBe(46);
  expect(functionalExercise("задача 359")).toBeUndefined();
  expect(functionalExercise("№0")).toBeUndefined();
  expect(functionalExercise("2")).toBeUndefined();
});
test("lower cortical region launches the five functional topics", async ({
  page: p,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("/");
  await p.locator("#boot").waitFor({ state: "detached" });
  const canvas = p.locator(".rendered canvas");
  await expect(canvas).toBeVisible();
  const b = (await canvas.boundingBox())!;
  const x = b.x + 0.42 * b.width,
    y = b.y + 0.66 * b.height;
  await p.mouse.move(x, y);
  await expect(p.locator(".zone2")).toHaveAttribute("data-lit", "true");
  await p.mouse.click(x, y);
  await expect(p).toHaveURL("/functional");
  await expect(p.locator(".orb[data-ready=true]")).toBeVisible();
  const buttons = p.locator(".piece:enabled");
  await expect(buttons).toHaveCount(5);
  for (let i = 0; i < 5; i++) {
    await buttons.nth(i).hover();
    await expect(buttons.nth(i)).toHaveAttribute("data-lit", "true");
  }
  await buttons.last().click();
  await expect(p.locator(".cell")).toHaveCount(4);
  expect(errors).toEqual([]);
});

test.describe("compact site", () => {
  test.use({
    hasTouch: true,
    reducedMotion: "reduce",
    viewport: { width: 360, height: 720 },
  });
  test("third touch area, lessons, both languages, workbook and search", async ({
    page: p,
  }) => {
    const errors: string[] = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto("/");
    await p.locator("#boot").waitFor({ state: "detached" });
    await p.locator(".touchBrain button").nth(2).tap();
    await expect(p).toHaveURL("/functional");
    await p.locator(".piece").last().tap();
    await p.locator(".cell").last().tap();
    await expect(p).toHaveURL("/functional/measure/lebesgue");
    await p.locator(".lessonTitle .showSurface").click();
    await expect(p.locator(".labResult annotation")).toContainText("=0");
    await p.locator(".labPresets button").nth(1).click();
    await expect(p.locator(".labResult annotation")).toContainText("=14");
    await p.locator(".quadLang [lang=uk]").click();
    await p.keyboard.press("Escape");
    await expect(p.locator(".lessonTitle h1")).toHaveText("Інтеграл Лебега");
    await p.locator(".pin3").click();
    await expect(p.locator(".practice")).toHaveCount(5);
    const links = p.locator(".readingLink:visible");
    await expect(links.first()).toContainText("334–358");
    await links.first().click();
    await expect(p.locator(".bookPicker select")).toHaveValue("functional");
    const paper = (k: number) =>
      p.locator('.pdfPaper[data-page="' + k + '"] canvas');
    await expect(paper(61)).toBeVisible();
    await p.keyboard.press("Escape");
    await links.last().click();
    await expect(paper(67)).toBeVisible();
    await p.keyboard.press("Escape");
    await p.keyboard.press("Control+k");
    await p.locator("dialog input").fill("№ 355");
    await p.keyboard.press("Enter");
    await expect(paper(64)).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test("critical mathematical cases in functional analysis", () => {
  expect(labs.resolvent.build([1, 3, 3]).result).toContain("\\in");
  expect(labs.fredholm.build([1, 2, 1]).result).toContain("notin");
  expect(labs.compact.build([4, 0.5]).label).toContain("неполное");
  expect(labs.convergence.build([5, 1, 0.5]).result).toContain("0.2");
  expect(labs.measurable.build([1, 2, 4, 2]).result).toContain("=4");
  expect(labs.compactop.build([4, 0]).result).toContain("approx 1");
});
