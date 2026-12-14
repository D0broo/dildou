import index from "../../content/books.json" with { type: "json" };
export type BookId = keyof typeof index;
export type Chapter = {
  page: number;
  title: string;
  exercises?: string;
  firstOnPage?: number[];
  hints?: number;
  printed?: number;
  solutions?: number;
  tasks?: number;
  answers?: number;
};
export const books: Record<
  BookId,
  { title: string; pages: number; chapters: Chapter[] }
> = index;
export const bookIds = Object.keys(index) as BookId[];
export function chapterAt(book: BookId, page: number) {
  const chapters = books[book].chapters;
  let found = chapters[0];
  for (const ch of chapters) {
    if (ch.page > page) break;
    found = ch;
  }
  return found;
}
export function courseBooks(url: string) {
  if (url.startsWith("/functional/"))
    return { lecture: "functional", workbook: "functional" } as const;
  const lecture: BookId = url.startsWith("/analysis/") ? "analysis" : "algebra";
  const workbook: BookId = lecture === "analysis" ? "calculus" : "geometry";
  return { lecture, workbook };
}
// In the scanned book, spread 1 is the cover. Spread 2 contains printed pages 2 and 3.
export const spread = (printed: number) => Math.floor(printed / 2) + 1;
export const pageLabel = (id: BookId, n: number) =>
  id === "problems" && n > 1
    ? n * 2 - 2 + (n === 241 ? "" : "–" + (n * 2 - 1))
    : String(n);

// The workbook uses continuous exercise numbers. Pages are one-based.
export function functionalExercise(query: string) {
  const matched = query
    .trim()
    .match(/^(?:(?:фа|fa)\s*)?(?:№|#|вправа|упражнение|задача)\s*(\d{1,3})$/iu);
  if (!matched) return;
  const number = Number(matched[1]);
  for (const ch of books.functional.chapters) {
    if (!ch.exercises || !ch.firstOnPage) continue;
    const [start, end] = ch.exercises.split("–").map(Number);
    if (number < start || number > end) continue;
    const offset = ch.firstOnPage.filter((n) => n <= number).length - 1;
    return { number, page: ch.page + offset };
  }
}
