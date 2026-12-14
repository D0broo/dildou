import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  LibraryBig,
  Minus,
  Plus,
  Search,
  X,
  BookOpen,
  ChevronDown,
  ListTree,
} from "lucide-react";
import { panel, read, useReading, useText } from "../app/model";
import { LiquidKey } from "../app/LiquidKey";
import { bookIds, books, chapterAt, pageLabel, type BookId } from "./books";
import "./library.css";
const shortTitle: Record<BookId, string> = {
  functional: "Функциональный анализ · Сборник|Функціональний аналіз · Збірник",
  analysis: "Анализ · Лекции|Аналіз · Лекції",
  calculus: "Анализ · Практикум|Аналіз · Практикум",
  algebra: "ЛААГ · Лекции|ЛААГ · Лекції",
  geometry: "ЛААГ · Практикум|ЛААГ · Практикум",
  problems: "Дубовик и Юрик|Дубовик і Юрик",
};
const Page = lazy(() => import("./Page"));

export default function Library() {
  const { book, page, answerOf, heading } = useReading(),
    t = useText();
  const selected = books[book],
    current = chapterAt(book, answerOf ?? page);
  const [zoom, setZoom] = useState(1),
    [sidebar, show] = useState(false),
    [filter, query] = useState("");
  const close = useRef<HTMLButtonElement>(null);
  const toc = useRef<HTMLDivElement>(null);
  const source = "/sources/" + book + ".pdf#page=" + page;
  const scan = book === "problems";
  const jump = (n: number, forChapter?: number) => {
    if (Number.isInteger(n) && n >= 1 && n <= selected.pages) {
      read(book, n, forChapter);
      show(false);
    }
  };
  useEffect(() => {
    close.current?.focus();
  }, []);
  useEffect(() => {
    const active = toc.current?.querySelector<HTMLElement>(
      '[aria-current="location"]',
    );
    if (active && !filter) active.scrollIntoView({ block: "nearest" });
  }, [current, filter, sidebar]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        sidebar
      )
        return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        jump(page + (e.key === "ArrowLeft" ? -1 : 1));
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [book, page, sidebar]);
  const chapters = selected.chapters.filter((c) =>
    c.title
      .toLowerCase()
      .replace(/[’‘ʼ']/g, "")
      .includes(
        filter
          .trim()
          .toLowerCase()
          .replace(/[’‘ʼ']/g, ""),
      ),
  );
  return (
    <div className="shelf" data-index={sidebar}>
      <div className="shelfHead">
        <LiquidKey
          className="tocToggle"
          aria-label={t("Разделы книги|Розділи книги")}
          aria-expanded={sidebar}
          onClick={() => show(!sidebar)}
        >
          {sidebar ? <BookOpen /> : <ListTree />}
        </LiquidKey>
        <div className="shelfBrand">
          <LibraryBig />
          <div>
            <small>NeuroMath / 0{bookIds.length} PDF</small>
            <h2 id="drawerTitle">{t("Материалы|Матеріали")}</h2>
          </div>
        </div>
        <div className="bookPicker">
          <small>
            {t("Издание|Видання")}{" "}
            {String(bookIds.indexOf(book) + 1).padStart(2, "0")} / 0
            {bookIds.length} · UA
          </small>
          <span className="fullBookName">{t(selected.title)}</span>
          <span className="shortBookName">{t(shortTitle[book])}</span>
          <ChevronDown />
          <select
            aria-label={t("Выбрать книгу|Вибрати книгу")}
            value={book}
            onChange={(e) => {
              const id = e.target.value as BookId;
              query("");
              setZoom(1);
              read(id, 1);
            }}
          >
            {bookIds.map((id) => (
              <option key={id} value={id}>
                {t(books[id].title)} ({books[id].pages})
              </option>
            ))}
          </select>
        </div>
        <a
          href={source}
          target="_blank"
          rel="noopener"
          className="originalPdf"
          aria-label={t("Открыть оригинал PDF|Відкрити оригінал PDF")}
        >
          <span>PDF</span>
          <ExternalLink />
        </a>
        <button
          ref={close}
          className="closeBook"
          aria-label={t("Закрыть|Закрити")}
          onClick={() => panel(null)}
        >
          <X />
        </button>
      </div>
      <div className="bookRail">
        <label className="bookFilter">
          <Search />
          <input
            value={filter}
            onChange={(e) => {
              query(e.target.value);
              toc.current?.scrollTo(0, 0);
            }}
            placeholder={t("Поиск по разделам|Пошук за розділами")}
            aria-label={t("Поиск по разделам|Пошук за розділами")}
          />
        </label>
        <div className="bookToc" ref={toc}>
          {chapters.map((ch) => (
            <div key={ch.page}>
              <button
                className="tocItem"
                aria-current={ch === current ? "location" : undefined}
                onClick={() => jump(ch.page)}
              >
                <span>{t(ch.title)}</span>
                <small>{ch.printed ?? ch.page}</small>
              </button>
              {ch.exercises && ch.hints && (
                <div className="bookTasks">
                  <button onClick={() => jump(ch.page)}>
                    № {ch.exercises}
                  </button>
                  <button onClick={() => jump(ch.hints!)}>
                    {t("Указания|Вказівки")} {ch.hints}
                  </button>
                </div>
              )}
              {ch.tasks && (
                <div className="bookTasks">
                  <button onClick={() => jump(ch.tasks!)}>
                    {t("Задачи|Задачі")} {ch.tasks}
                  </button>
                  <button onClick={() => jump(ch.answers!, ch.page)}>
                    {t("Ответы|Відповіді")} {ch.answers}
                  </button>
                </div>
              )}
            </div>
          ))}
          {!chapters.length && <p>{t("Нет совпадений|Збігів немає")}</p>}
        </div>
        {scan && (
          <small className="scanNote">
            {t(
              "В оглавлении указаны печатные страницы. В PDF на одном развороте две страницы.|У змісті вказано друковані сторінки. У PDF на одному розвороті дві сторінки.",
            )}
          </small>
        )}
      </div>
      <div className="pageDesk">
        <div className="nowReading">
          <span>
            {answerOf ? t("Ответы|Відповіді") + " · " : ""}
            {heading ?? t(current.title)}
          </span>
          {scan && (
            <small>
              {t("с. ")}
              {pageLabel(book, page)}
            </small>
          )}
        </div>
        <Suspense
          fallback={
            <div className="pdfFrame">{t("Загрузка…|Завантаження…")}</div>
          }
        >
          <Page key={book} book={book} page={page} zoom={zoom} />
        </Suspense>
        <div className="pageTools">
          <div>
            <LiquidKey
              aria-label={t("Предыдущая страница|Попередня сторінка")}
              disabled={page === 1}
              onClick={() => jump(page - 1)}
            >
              <ArrowLeft />
            </LiquidKey>
            <label>
              <span>{scan ? "PDF" : t("Стр.|Стор.")}</span>
              <input
                key={book + page}
                type="number"
                inputMode="numeric"
                min={1}
                max={selected.pages}
                defaultValue={page}
                aria-label={t("Страница PDF|Сторінка PDF")}
                onFocus={(e) => e.target.select()}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
                onBlur={(e) => {
                  const field = e.currentTarget;
                  if (
                    field.value &&
                    field.validity.valid &&
                    field.valueAsNumber !== page
                  )
                    jump(field.valueAsNumber);
                  else field.value = String(page);
                }}
              />{" "}
              / {selected.pages}
            </label>
            <LiquidKey
              aria-label={t("Следующая страница|Наступна сторінка")}
              disabled={page === selected.pages}
              onClick={() => jump(page + 1)}
            >
              <ArrowRight />
            </LiquidKey>
          </div>
          <div>
            <LiquidKey
              aria-label={t("Уменьшить|Зменшити")}
              disabled={zoom <= 0.5}
              onClick={() => setZoom(zoom - 0.25)}
            >
              <Minus />
            </LiquidKey>
            <button
              className="zoomReset"
              aria-label={t("Сбросить масштаб|Скинути масштаб")}
              onClick={() => setZoom(1)}
            >
              {Math.round(zoom * 100)}%
            </button>
            <LiquidKey
              aria-label={t("Увеличить|Збільшити")}
              disabled={zoom >= 3}
              onClick={() => setZoom(zoom + 0.25)}
            >
              <Plus />
            </LiquidKey>
          </div>
        </div>
      </div>
    </div>
  );
}
