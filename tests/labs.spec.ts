import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import katex from "katex";
import { labs } from "../src/lesson/labs";
import { valueOf } from "../src/lesson/labs/plot";

test.use({
  channel: "chrome",
  baseURL: "http://localhost:5180",
  reducedMotion: "reduce",
});

test("each lesson has a visualization with valid math at all presets and slider limits", () => {
  const catalog = JSON.parse(readFileSync("content/catalog.json", "utf8"));
  const ids: string[] = [];
  for (const section in catalog)
    for (const topic in catalog[section].topics) {
      const data = JSON.parse(
        readFileSync(
          ["content", section, topic, "topic.json"].join("/"),
          "utf8",
        ),
      );
      ids.push(...data.lessons.map((lesson: { id: string }) => lesson.id));
    }
  expect([...Object.keys(labs), "surfaces"].sort()).toEqual(ids.sort());
  for (const [id, lab] of Object.entries(labs)) {
    const initial = lab.fields.map((f) => f[5]);
    const cases: number[][] = [
      initial,
      ...lab.presets.map((p) => p.slice(1) as number[]),
    ];
    for (let i = 0; i < initial.length; i++) {
      const [, , min, max] = lab.fields[i];
      for (const v of [min, max, 0])
        if (v >= min && v <= max)
          cases.push(initial.map((x, j) => (i === j ? v : x)));
    }
    cases.push(
      lab.fields.map((f) => f[2]),
      lab.fields.map((f) => f[3]),
    );
    for (const v of cases) {
      expect(
        lab.fields.map((f, i) => valueOf(f, v[i])),
        id,
      ).toEqual(v);
      const scene = lab.build(v);
      const [l, r, b, t] = scene.bounds;
      expect(
        l < r && b < t && scene.bounds.every(Number.isFinite),
        id,
      ).toBeTruthy();
      for (const formula of [...scene.formula, scene.result]) {
        expect(formula, id).not.toMatch(/NaN|Infinity|undefined/);
        katex.renderToString(formula, { throwOnError: true, strict: "error" });
      }
      expect(scene.note.split("|"), id).toHaveLength(2);
      expect(
        scene.note.split("|").every((s) => s.length > 8),
        id,
      ).toBeTruthy();
      if (scene.drag) {
        const moved = scene.drag((l + r) / 2, (b + t) / 2);
        expect(
          moved.length === v.length && moved.every(Number.isFinite),
          id,
        ).toBeTruthy();
      }
    }
  }
});

test("singular and limiting cases match the examples", () => {
  expect(labs.derivative.build([0.375, 0]).result).toBe("f'(a)=0");
  expect(labs.sequences.build([0.001, 999]).result).toContain("N=999");
  expect(labs.sets.build([2, 2, 2]).formula[1]).toContain("\\{2\\}");
  expect(labs.inverse.build([1, 2, 1, 2]).result).toContain("\\nexists");
  expect(labs.cramer.build([-1, 5, 1]).result).toBe("\\varnothing");
  expect(labs.cross.build([2, 3, 4, 1]).result).toContain("V=24");
  expect(labs.plane.build([1, 2, 3, 3]).result).toContain("approx1");
  expect(labs.intersection.build([1, 0, 4]).result).toBe("\\varnothing");
  expect(labs.numbers.build([3, 1, 1, -1, 1]).result).toContain("1+2i");
  expect(labs.polar.build([45, 2, 4]).result).toContain("-4+0i");
  for (const rank of [0, 1, 2])
    expect(
      labs.rank.build(labs.rank.presets[rank].slice(1) as number[]).result,
    ).toContain("=" + rank);
});
async function drag(p: Page) {
  const r = (await p.locator(".quadCanvas").boundingBox())!;
  await p.mouse.move(r.x + r.width * 0.4, r.y + r.height * 0.56);
  await p.mouse.down();
  await p.mouse.move(r.x + r.width * 0.64, r.y + r.height * 0.42, { steps: 6 });
  await p.mouse.up();
}
async function image(p: Page) {
  return p.locator(".quadCanvas").evaluate((c: HTMLCanvasElement) => {
    const { width: w, height: h } = c;
    const data = c.getContext("2d")!.getImageData(0, 0, w, h).data;
    const sample: number[] = [];
    for (let y = 0; y < h; y += 6)
      for (let x = 0; x < w; x += 6) sample.push(data[(x + w * y) * 4 + 3]);
    return sample;
  });
}
function delta(before: number[], after: number[]) {
  expect(after.length).toEqual(before.length);
  return (
    after.reduce((v, s, i) => v + Math.abs(s - before[i]), 0) / after.length
  );
}
test("a graph can be changed by dragging, a preset, a number or playback without losing the lesson", async ({
  page: p,
}) => {
  const path = "/analysis/derivatives/derivative";
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(path);
  await p.locator("#boot").waitFor({ state: "detached" });
  await p.locator(".lessonTitle .showSurface").click();
  await expect(p).toHaveURL(path + "#lab");
  await expect(p.locator(".quadCanvas")).toBeVisible();
  const a = p.locator("#lab-0"),
    h = p.locator("#lab-1");
  await drag(p);
  await expect(a).not.toHaveValue("1");
  await p.locator(".labPresets button").nth(1).click();
  await expect(a).toHaveValue("0.375");
  await expect(h).toHaveValue("0");
  await expect(p.locator(".labResult annotation")).toContainText("=0");
  await p.locator(".labSlider input[type=number]").last().fill("1");
  await p.locator(".quadLang [lang=uk]").click();
  await expect(p.locator(".labResult")).toContainText("Нахил січної");
  await expect(h).toHaveValue("1");
  await p.locator(".labFooter button").first().click();
  await expect(h).not.toHaveValue("1");
  await p.locator(".quadControlHead button").click();
  await expect(h).toHaveValue("0.7");
  await p.keyboard.press("Escape");
  await expect(p.locator("dialog")).not.toBeVisible();
  await expect(p).toHaveURL(path);
  expect(errors).toEqual([]);
});
test("3D graphs rotate and respond to coefficients and narrow screens", async ({
  page: p,
}) => {
  await p.goto("/algebra/eigen/forms#lab");
  await p.locator("#boot").waitFor({ state: "detached" });
  await expect(p.locator(".quadCanvas")).toBeVisible();
  const before = await image(p);
  await drag(p);
  const after = await image(p);
  expect(delta(before, after)).toBeGreaterThan(3);
  await p.locator(".labFooter button").last().click();
  expect(delta(before, await image(p))).toBeLessThan(1);
  await p.locator("#lab-0").fill("-1");
  await expect(p.locator(".quadObservation")).toContainText("Знакопеременная");
  expect(delta(before, await image(p))).toBeGreaterThan(3);
  for (const [width, height] of [
    [320, 568],
    [390, 810],
    [760, 375],
    [1024, 768],
    [1920, 1080],
  ]) {
    await p.setViewportSize({ width, height });
    expect(
      await p.evaluate(() =>
        [
          ...document.querySelectorAll(
            "dialog,.quadLab,.quadControls,.quadStage,.lessonTitle,.quadFormula,.labResult",
          ),
        ].every((el) => el.scrollWidth <= el.clientWidth + 2),
      ),
    ).toBeTruthy();
  }
});
