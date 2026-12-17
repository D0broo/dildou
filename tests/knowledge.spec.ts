import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { nodes, pathTo } from "../src/knowledge/paths";
test.use({
  channel: "chrome",
  baseURL: "http://localhost:5180",
  reducedMotion: "reduce",
});
test("the knowledge network covers every topic and all prerequisite branches", () => {
  const catalog = JSON.parse(readFileSync("content/catalog.json", "utf8"));
  const urls = Object.keys(catalog).flatMap((s) =>
    Object.keys(catalog[s].topics).map((t) => "/" + s + "/" + t),
  );
  expect(nodes.map((n) => n.url).sort()).toEqual(urls.sort());
  expect(pathTo("integrals").map((n) => n.id)).toEqual([
    "intro",
    "limits",
    "derivatives",
    "integrals",
  ]);
  expect(pathTo("curves").map((n) => n.id)).toEqual([
    "matrices",
    "systems",
    "vectors",
    "planes",
    "curves",
  ]);
  for (const node of nodes) {
    const p = pathTo(node.id);
    expect(p.at(-1)).toBe(node);
    for (const parent of node.needs)
      expect(p.slice(0, -1).map((n) => n.id)).toContain(parent);
  }
});
async function open(p: Page, url: string) {
  await p.goto(url);
  await p.locator("#boot").waitFor({ state: "detached", timeout: 15000 });
}
test("select a subject, follow the chain, zoom from lessons and open an individual satellite", async ({
  page: p,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await open(p, "/");
  await p.locator(".networkKey").click();
  await expect(p.locator(".synapse")).toHaveCount(16);
  await expect(p.locator(".satellite")).toHaveCount(55);
  await p.locator('[data-id="integrals"] .synapse').click();
  await expect(p.locator(".networkEdges [data-lit=true]")).toHaveCount(3);
  await expect(p.locator(".netPath button")).toHaveText([
    "Множества и функции",
    "Пределы",
    "Производная",
    "Интегралы",
  ]);
  await p.locator(".netGo .primary").click();
  await expect(p).toHaveURL("/analysis/integrals");
  await p.locator(".allTopics").click();
  await expect(p.locator(".netPath button")).toHaveCount(4);
  await p.locator("[data-id=derivatives] .synapse").click();
  await p.locator("[data-id=derivatives] .synapse").click();
  await expect(p.locator(".netWorld")).toHaveAttribute("data-detail", "true");
  await p.locator(".lang [lang=uk]").click();
  await expect(p.locator(".netPath button").last()).toHaveText("Похідна");
  await p.locator("[data-id=derivatives] .satellite").first().click();
  await expect(p).toHaveURL("/analysis/derivatives/derivative");
  await expect(p.locator(".lessonTitle h1")).toBeVisible();
  expect(errors).toEqual([]);
});
test("wheel zoom, mouse pan and fit leave the active path intact", async ({
  page: p,
}) => {
  await open(p, "/map?topic=curves");
  const frame = p.locator(".netFrame"),
    world = p.locator(".netWorld");
  await expect(p.locator(".netPath button")).toHaveCount(5);
  await frame.hover();
  await p.mouse.wheel(0, -170);
  await expect(p.locator(".netTools output")).not.toHaveText("100%");
  const first = await world.getAttribute("style");
  await p.mouse.down();
  await p.mouse.move(290, 250, { steps: 6 });
  await p.mouse.up();
  await expect(world).not.toHaveAttribute("style", first!);
  await expect(p.locator(".netPath button")).toHaveCount(5);
  await p.locator(".netTools button").last().click();
  await expect(p.locator(".netTools output")).toHaveText("100%");
  await p.keyboard.press("Escape");
  await expect(p.locator(".netPath")).toHaveCount(0);
});
test("mobile layout, pinch, saved settings, and sound opt-in", async ({
  browser,
}) => {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  try {
    await p.addInitScript(() => {
      const create = AudioContext.prototype.createOscillator;
      AudioContext.prototype.createOscillator = function () {
        const el = document.documentElement;
        el.dataset.tones = String(Number(el.dataset.tones ?? 0) + 1);
        return create.call(this);
      };
    });
    await open(p, "http://localhost:5180/map");
    await p.locator("[data-id=curves] .synapse").tap();
    await expect(p.locator(".netPath button")).toHaveCount(5);
    await expect(p.locator("html")).not.toHaveAttribute("data-tones", /.+/);
    await p.locator(".burgerKey").tap();
    await p.locator(".preferencesKey").tap();
    await p.getByRole("switch").first().tap();
    await p.getByRole("switch").last().tap();
    await expect(p.locator("html")).toHaveAttribute("data-tones", "2");
    await p.locator(".qualityOptions button").first().tap();
    await p.locator("#intensity").fill("30");
    await p.locator(".settings .dismiss").tap();
    await p.reload();
    await p.locator("#boot").waitFor({ state: "detached" });
    await expect(p.locator("html")).toHaveAttribute("data-theme", "night");
    await expect(p.locator("html")).toHaveAttribute("data-quality", "eco");
    await p.locator("[data-id=limits] .synapse").tap();
    await expect(p.locator("html")).toHaveAttribute("data-tones", "2");
    const session = await p.context().newCDPSession(p);
    for (let i = 0; i <= 7; i++)
      await session.send("Input.dispatchTouchEvent", {
        type: i ? "touchMove" : "touchStart",
        touchPoints: [
          { x: 160 - i * 12, y: 400, id: 1 },
          { x: 230 + i * 12, y: 400, id: 2 },
        ],
      });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect(p.locator(".netWorld")).toHaveAttribute("data-detail", "true");
    await p.locator(".netTools button").last().tap();
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [820, 390],
      [1024, 768],
      [1366, 850],
    ]) {
      await p.setViewportSize({ width, height });
      await expect
        .poll(() =>
          p.evaluate(() => {
            const r = document
              .querySelector(".netFrame")!
              .getBoundingClientRect();
            const head = document.querySelector(".mast")!;
            return (
              head.scrollWidth <= head.clientWidth + 1 &&
              [...document.querySelectorAll(".soma")].every((el) => {
                const b = el.getBoundingClientRect();
                return (
                  b.left >= r.left &&
                  b.right <= r.right &&
                  b.top >= r.top &&
                  b.bottom <= r.bottom
                );
              })
            );
          }),
        )
        .toBeTruthy();
    }
    await p.locator(".preferencesKey").tap();
    await expect(p.locator("#intensity")).toHaveValue("30");
    await p.locator(".restorePrefs button").tap();
    await expect(p.locator("html")).toHaveAttribute("data-theme", "day");
    await expect(p.getByRole("switch").last()).toHaveAttribute(
      "aria-checked",
      "false",
    );
  } finally {
    await p.close();
  }
});
