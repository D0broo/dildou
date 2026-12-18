import { test, expect, type Page } from "@playwright/test";
import {
  formula,
  integral,
  coefficients,
  quadrature,
} from "../src/laboratory/expression";
import {
  reduce,
  mesh,
  transform,
  add,
  dot,
  transpose,
  product,
  eliminate,
  eye,
  determinant,
} from "../src/laboratory/algebra";
import {
  initial,
  presets,
  geometry,
  curves,
  steps,
} from "../src/laboratory/experiments";
import katex from "katex";
test.use({
  channel: "chrome",
  baseURL: process.env.LAB_URL ?? "http://localhost:5180",
  reducedMotion: "reduce",
});
test("diagonalization preserves the original implicit equation for every patch", () => {
  const list = [
    ...presets[0],
    "x^2+2xy+y^2=4",
    "x^2-2xy+y^2=x+z",
    "(x-1)^2+y^2=0",
    "x²-4y²=1",
    "x²-y²=0",
    "x²=0",
    "x²+y²+z²=0",
    "x² + y² + z² = -1",
    "x²+y²+2z²+2xy-3xz+yz+4x-3y-2z=6",
    "2x² - 2y² + 3z² + 4xy + 6xz - yz = 1",
  ];
  let count = 0;
  for (const raw of list) {
    const q = reduce(coefficients(raw)),
      patches = mesh(q, 0.7).patches;
    expect(determinant(q.q)).toBeCloseTo(1, 9);
    const diagonal = product(product(q.q, q.A), transpose(q.q));
    expect(
      Math.max(
        ...diagonal.flatMap((row, i) =>
          row.map((x, j) => Math.abs(x - (i === j ? q.d[i] : 0))),
        ),
      ),
    ).toBeLessThan(1e-8);
    const c = coefficients(raw);
    let worst = 0;
    for (const p of patches)
      for (const row of p.points)
        for (const v of row) {
          const world = add(q.center, transform(transpose(q.q), v));
          const residual =
            dot(world, transform(q.A, world)) + dot(q.l, world) - c[9];
          worst = Math.max(worst, Math.abs(residual));
          count++;
        }
    expect(worst, raw).toBeLessThan(1e-7);
  }
  expect(count).toBeGreaterThan(8000);
  expect(reduce(coefficients(presets[0][1])).equation).toBe("4u^2+2v^2+2w^2=8");
  expect(reduce(coefficients("x²+y²+z²=-1")).name).toContain("Нет");
  expect(reduce(coefficients("(x-1)^2+(y+1)^2+z^2=4")).center).toEqual([
    1, -1, 0,
  ]);
});
test("typed expressions, Taylor coefficients, integrals, inverse and rank", () => {
  expect(formula("-x^2 + 2x").f(3)).toBe(-3);
  expect(formula("sin(pi/2)").f(0)).toBeCloseTo(1);
  expect(formula("sin(x)").series(0, 5)[5]).toBeCloseTo(1 / 120);
  expect(formula("(x^2-1)/(x-2)").series(1, 2)[1]).toBeCloseTo(-2);
  expect(formula("exp(-x²)").series(0, 4)[4]).toBeCloseTo(0.5);
  expect(formula("ln(x)").series(-1)[1]).toBeNaN();
  expect(integral(formula("x^2").f, 0, 2)).toBeCloseTo(8 / 3, 6);
  expect(integral(Math.sqrt, 0, 2)).toBeCloseTo((4 * Math.SQRT2) / 3, 6);
  expect(integral(Math.sin, Math.PI, 0)).toBeCloseTo(-2, 6);
  expect(integral((x) => 1 / x, -1, 1)).toBeNaN();
  expect(integral((x) => 1 / (x - 0.2), -1, 1)).toBeNaN();
  expect(quadrature((x) => x * x, 0, 2, 1000)).toBeCloseTo(8 / 3, 5);
  for (const raw of [
    "x;1",
    "cos(y)",
    "x=2",
    "x.constructor",
    "x(",
    "sin",
    "window",
    "x^",
  ])
    expect(() => formula(raw)).toThrow();
  for (const raw of ["x", "z^3", "xy=xz^2", "x²=z/0", "x^2==4", "sin(x)=0"])
    expect(() => coefficients(raw)).toThrow();
  const m = [
    [2, 1, 1],
    [2, 3, 1],
    [4, 2, 3],
  ];
  const r = eliminate(m);
  expect(r.rank).toBe(3);
  expect(r.det).toBe(4);
  expect(product(m, r.inverse!)).toEqual(eye(3));
  expect(
    eliminate([
      [1, 1],
      [2, 2],
    ]).rank,
  ).toBe(1);
  for (let tab = 0; tab < presets.length; tab++)
    for (let i = 0; i < presets[tab].length; i++) {
      const s = initial(tab, i),
        g = geometry(s, 1),
        f = curves(s);
      for (const [, math] of steps(s, g, f))
        if (math) katex.renderToString(math, { throwOnError: true });
    }
});
const open = async (page: Page) => {
  await page.goto("/lab");
  await page.locator("#boot").waitFor({ state: "detached" });
  await expect(page.locator(".benchSpace")).toBeVisible();
};
test("free input, interactions, linked lessons and local persistence", async ({
  page: p,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await open(p);
  const input = p.locator(".exprEntry textarea");
  await input.fill(presets[0][1]);
  await input.press("Enter");
  await expect(p.locator(".stageTitle h2")).toHaveText("Эллипсоид");
  await p.locator(".goTime").click();
  await expect(p.locator(".timeLine output")).toHaveText("100%");
  await p.locator(".storeBench").click();
  await p.reload();
  await p.locator("#boot").waitFor({ state: "detached" });
  await p.locator(".benchBook .instrument").click();
  await p.locator(".benchResources button").first().click();
  await expect(p.locator(".stageTitle h2")).toHaveText("Эллипсоид");
  await input.fill("x^3");
  await input.press("Enter");
  await expect(p.locator(".benchError")).toBeVisible();
  await p.locator(".benchFoot button").first().click();
  await expect(p.locator(".benchStep")).toHaveCount(5);
  await expect(p.locator(".katex-error")).toHaveCount(0);
  await p.keyboard.press("Escape");
  await p.locator(".benchFoot button").last().click();
  await p.locator(".benchResources button").first().click();
  await expect(p.locator(".netPath button")).toHaveCount(5);
  await p.goBack();
  await expect(p.locator(".stageTitle h2")).toHaveText("Эллипсоид");
  await p.locator(".benchFoot button").last().click();
  await p.locator(".benchResources button").last().click();
  await expect(p.locator(".lessonTitle h1")).toBeVisible();
  await expect(p).toHaveURL(/principal-axes/);
  await p.locator(".labEntry").click();
  await expect(p.locator(".benchSpace")).toBeVisible();
  expect(errors).toEqual([]);
});
test("all tools support both languages, presets, compact displays and full screen", async ({
  page: p,
}) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.setViewportSize({ width: 390, height: 844 });
  await open(p);
  await p.locator(".burgerKey").click();
  await p.locator(".lang [lang=uk]").click();
  await p.keyboard.press("Escape");
  await expect(p.locator(".benchHead h1")).toHaveText("Лабораторія");
  for (const tab of [0, 1, 2, 3, 4]) {
    await p.locator(".benchTabs button").nth(tab).click();
    for (let i = 0; i < presets[tab].length; i++) {
      await p.locator(".demoSelect select").selectOption(String(i));
      expect(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      ).toBeTruthy();
    }
    await p.locator(".stageTools button").last().click();
    await expect(p.locator(".isExpanded")).toBeVisible();
    await p.keyboard.press("Escape");
    await p.locator(".benchFoot button").first().click();
    await expect(p.locator(".benchStep").first()).toBeVisible();
    await expect(p.locator(".katex-error")).toHaveCount(0);
    await p.keyboard.press("Escape");
    await p.locator(".benchFoot button").last().click();
    await expect(p.locator(".benchResources button").first()).toBeVisible();
    await p.keyboard.press("Escape");
  }
  expect(errors).toEqual([]);
});
