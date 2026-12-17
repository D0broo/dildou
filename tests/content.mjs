import katex from "katex";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const get = (path) => JSON.parse(readFileSync("content/" + path + ".json"));
const books = get("books");
const catalog = get("catalog");
let count = 0,
  total = 0,
  worked = 0,
  problems = 0,
  pages = 0;
for (const [key, b] of Object.entries(books)) {
  pages += b.pages;
  assert.equal(
    createHash("sha256")
      .update(readFileSync("public/sources/" + key + ".pdf"))
      .digest("hex"),
    b.sha256,
  );
  assert.equal(b.chapters[0].page, 1);
  let last = 0;
  for (const c of b.chapters) {
    assert.equal(c.title.split("|").length, 2);
    assert(c.page > last && c.page <= b.pages);
    if (c.printed) assert.equal(c.page, Math.floor(c.printed / 2) + 1);
    if (c.solutions)
      assert(b.chapters.some((x) => x.printed === c.solutions && x.answerKey));
    if (c.tasks)
      assert(c.page <= c.tasks && c.tasks <= c.answers && c.answers <= b.pages);
    last = c.page;
  }
}
assert.equal(pages, 802);
for (const [section, value] of Object.entries(catalog)) {
  const workbook =
    books[
      section === "functional"
        ? "functional"
        : section === "analysis"
          ? "calculus"
          : "geometry"
    ];
  const lectures = new Set(),
    exercises = new Set();
  for (const topic in value.topics) {
    const { lessons } = get(section + "/" + topic + "/topic");
    assert(lessons.length > 0);
    assert.equal(new Set(lessons.map((l) => l.id)).size, lessons.length);
    total += lessons.length;
    for (const l of lessons) {
      const num = Number(l.lecture.split(" ")[0]);
      lectures.add(num);
      assert(
        l.refs.lecture >= books[section].chapters[num].page &&
          l.refs.lecture <=
            (books[section].chapters[num + 1]?.page ?? books[section].pages),
      );
      if (l.source)
        assert(l.refs.example > 0 && l.refs.example <= workbook.pages);
      assert.equal(l.examples.length, 2);
      worked += 1 + l.examples.length;
      problems += l.practice.length;
      for (const example of l.examples) {
        assert(example.working.length >= 2, l.id);
        for (const step of example.working) assert.equal(step.length, 2, l.id);
      }
      assert.equal(
        new Set([
          l.problem,
          ...l.examples.map((x) => x.problem),
          ...l.practice.map((p) => p[1]),
        ]).size,
        3 + l.practice.length,
        l.id,
      );
      assert(
        l.practice.length >= 5 &&
          l.theory.filter((x) => !x.startsWith("$")).length >= 3,
        l.id,
      );
      assert(l.theory.filter((x) => x.startsWith("$")).length >= 2, l.id);
      if (l.refs.focus) {
        const f = l.refs.focus;
        assert(
          f.title.split("|").length === 2 &&
            f.example > 0 &&
            f.example <= workbook.pages,
        );
        assert.equal(f.tasks === null, f.answers === null, l.id);
        if (f.tasks !== null) {
          assert.equal(l.refs.work.length, 1, l.id);
          assert(
            f.example <= f.tasks &&
              f.tasks <= f.answers &&
              f.answers <= workbook.pages,
          );
        }
      }
      for (const p of [...l.refs.work, ...(l.refs.supplement ?? [])]) {
        assert(
          workbook.chapters.some((c) => c.page === p && c.tasks && c.answers),
          l.id + " " + p,
        );
        exercises.add(p);
      }
      for (const p of l.refs.review) assert(p > 0 && p <= workbook.pages);
      for (const p of [...l.refs.extra, ...(l.refs.reading ?? [])])
        assert(p >= 1 && p <= 480);
      const lines = [...l.theory, ...l.proof];
      for (const v of [
        l.title,
        l.goal,
        l.caution,
        l.detailTitle,
        ...l.examples.flatMap((e) => [
          e.goal,
          e.hint,
          ...e.working.map(([title]) => title),
        ]),
        ...l.practice.map((p) => p[0]).filter((x) => x.includes("|")),
        l.base,
        l.hint,
        ...lines.filter((x) => !x.startsWith("$")),
        ...l.steps.flatMap(([title, , why]) => [title, why]),
        ...l.practice.map((x) => x[3]),
      ])
        assert.ok(v.split("|").length === 2 && v.split("|").every(Boolean), v);
      assert.ok(l.practice.length && l.steps.length >= 2);
      for (const f of [
        l.problem,
        ...l.examples.flatMap((e) => [
          e.problem,
          ...e.working.map(([, line]) => line),
          e.answer,
        ]),
        l.answer,
        ...lines.filter((x) => x.startsWith("$")).map((x) => x.slice(1)),
        ...l.steps.map((x) => x[1]),
        ...l.practice.flatMap((x) => x.slice(1, 3)),
      ]) {
        assert(typeof f === "string" && f.trim(), l.id);
        katex.renderToString(f, { throwOnError: true, strict: "error" });
        count++;
      }
    }
  }
  if (section === "functional") {
    const chapters = books.functional.chapters.filter((c) => c.exercises);
    assert.equal(chapters.length, 14);
    assert.equal(lectures.size, chapters.length);
    let next = 1;
    for (const ch of chapters) {
      const [a, b] = ch.exercises.split("–").map(Number);
      assert.equal(a, next);
      const endPage = books.functional.chapters.find(
        (item) => item.page > ch.page,
      ).page;
      assert.equal(ch.firstOnPage.length, endPage - ch.page);
      assert.equal(ch.firstOnPage[0], a);
      assert(
        ch.firstOnPage.every(
          (n, i) => n <= b && (!i || n > ch.firstOnPage[i - 1]),
        ),
      );
      assert(b >= a);
      next = b + 1;
      assert(ch.hints >= 65 && ch.hints <= 67);
    }
    assert.equal(next, 359);
  } else assert.equal(lectures.size, books[section].chapters.length - 1);
  assert.equal(exercises.size, workbook.chapters.filter((c) => c.tasks).length);
}
console.log(total, "lessons,", pages, "pages");
console.log(worked, "worked examples,", problems, "practice problems");
console.log(count, "valid KaTeX expressions");
