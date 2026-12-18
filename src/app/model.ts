import { create } from "zustand";
import catalog from "../../content/catalog.json";
import type { BookId } from "../sources/books";
export type Lesson = {
  goal: string;
  caution: string;
  detailTitle: string;
  examples: {
    goal: string;
    problem: string;
    hint: string;
    working: [string, string][];
    answer: string;
  }[];
  refs: {
    example?: number;
    focus?: {
      example: number;
      tasks: number | null;
      answers: number | null;
      title: string;
    };
    supplement?: number[];
    lecture: number;
    review: number[];
    work: number[];
    extra: number[];
    reading?: number[];
  };
  id: string;
  title: string;
  lecture: string;
  base: string;
  theory: string[];
  proof: string[];
  source: string;
  problem: string;
  hint: string;
  steps: [string, string, string][];
  answer: string;
  practice: [string, string, string, string][];
};
type Topic = { title: string; description: string; lessons: Lesson[] };
const files = import.meta.glob<Topic>("../../content/*/*/topic.json", {
  eager: true,
  import: "default",
});
export const topics = Object.fromEntries(
  Object.entries(files).map(([p, data]) => [
    p.split("content")[1].replace("/topic.json", ""),
    data,
  ]),
);
export const sections = Object.entries(catalog).map(([slug, s]) => {
  const path = "/" + slug;
  const entries: Record<string, string> = Object.fromEntries(
    Object.entries(s.topics).map(([k, v]) => [path + "/" + k, v]),
  );
  for (const [p, t] of Object.entries(topics))
    if (p.startsWith(path + "/")) entries[p] ??= t.title;
  return { path, title: s.title, entries: Object.entries(entries) };
});
export const pilot = "/analysis/limits";
function route() {
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const [, s, t, id] = path.split("/");
  const section = sections.find((x) => x.path === "/" + s);
  const url = "/" + s + "/" + t;
  const topic = topics[url];
  const lesson = topic?.lessons.find((l) => l.id === id);
  const state =
    path === "/lab"
      ? "LABORATORY"
      : path === "/map"
        ? "KNOWLEDGE_MAP"
        : path === "/"
          ? "BRAIN_OVERVIEW"
          : path === section?.path
            ? "PUZZLE_EXPLODED"
            : topic && path === url
              ? "NEURAL_GRAPH"
              : lesson && path === url + "/" + id
                ? "LESSON_OVERLAY"
                : null;
  return { path, section, topic, url, lesson, state };
}
type Panel =
  "navigation" | "settings" | "menu" | "search" | "library" | "surface" | null;
const labHash = () => ["#lab", "#3d"].includes(location.hash);
function initialPanel(): Panel {
  return route().state === "LESSON_OVERLAY" && labHash() ? "surface" : null;
}
const lang = localStorage.getItem("language") === "uk" ? "uk" : "ru";
export const useApp = create(() => ({
  ...route(),
  lang: lang as "uk" | "ru",
  panel: initialPanel(),
  surfaceExample: -1,
}));
// Turning pages should not render the underlying graph or lesson again.
export const useReading = create<{
  book: BookId;
  page: number;
  answerOf?: number;
  heading?: string;
}>(() => ({ book: "analysis", page: 1 }));
export function useText() {
  const lang = useApp((s) => s.lang);
  return (v: string) => v.split("|")[lang === "uk" ? 1 : 0] ?? v;
}
export function panel(value: Panel) {
  if (useApp.getState().panel === "surface" && labHash()) {
    history.replaceState(
      history.state,
      "",
      location.pathname + location.search,
    );
  }
  useApp.setState({ panel: value });
}
export function openSurface(example = -1) {
  const hash = useApp.getState().lesson?.id === "surfaces" ? "#3d" : "#lab";
  history.replaceState(
    history.state,
    "",
    location.pathname + location.search + hash,
  );
  useApp.setState({ panel: "surface", surfaceExample: example });
}
export function read(
  book: BookId,
  page: number,
  answerOf?: number,
  heading?: string,
) {
  useReading.setState({ book, page, answerOf, heading });
  if (useApp.getState().panel !== "library") panel("library");
}
function sync() {
  useApp.setState({ ...route(), panel: initialPanel(), surfaceExample: -1 });
  window.scrollTo({ top: 0, behavior: "instant" });
}
window.addEventListener("popstate", sync);
export function go(path: string) {
  if (path !== location.pathname) history.pushState(null, "", path);
  sync();
}
export function openMap() {
  const { topic, url, path } = useApp.getState();
  if (path === "/map") return;
  history.pushState(
    { from: path },
    "",
    "/map" + (topic ? "?topic=" + url.split("/").at(-1) : ""),
  );
  sync();
}
export function leaveMap() {
  if (history.state?.from) history.back();
  else go("/");
}
