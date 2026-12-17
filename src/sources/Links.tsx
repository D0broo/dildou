import {
  BookOpen,
  LibraryBig,
  ArrowUpRight,
  NotebookPen,
  FileCheck2,
} from "lucide-react";
import { read, useApp, useText } from "../app/model";
import { books, courseBooks, chapterAt, spread, type BookId } from "./books";

type Link = {
  book: BookId;
  page: number;
  name: string;
  printed?: number;
  answer?: boolean;
  answerOf?: number;
};
// Page 16 and the start of section 1.3 on page 17 share a single PDF sheet.
const printedChapters = [...books.problems.chapters].reverse();
const printedChapter = (page: number) =>
  printedChapters.find((c) => c.printed !== undefined && c.printed <= page)!;
const scanSections: Partial<Record<number, string>> = {
  15: "Обратная матрица|Обернена матриця",
  16: "Ранг матрицы|Ранг матриці",
  20: "Метод Гаусса|Метод Гаусса",
  82: "Эллипс с перенесённым центром|Еліпс зі зміщеним центром",
  83: "Каноническое уравнение гиперболы|Канонічне рівняння гіперболи",
  86: "Перенос центра гиперболы|Перенесення центра гіперболи",
  87: "Парабола со смещённой вершиной|Парабола зі зміщеною вершиною",
  89: "Вырожденные кривые|Вироджені криві",
  99: "Канонические уравнения поверхностей|Канонічні рівняння поверхонь",
  104: "Собственные числа и векторы|Власні числа й вектори",
  106: "Задачи на собственные векторы|Задачі на власні вектори",
  108: "Матрица квадратичной формы|Матриця квадратичної форми",
  110: "Приведение к каноническому виду|Зведення до канонічного вигляду",
  111: "§ 8.3 · Общее уравнение|§ 8.3 · Загальне рівняння",
  112: "Главные оси поверхности|Головні осі поверхні",
  114: "Поверхности № 501–509 и пример для кривой|Поверхні № 501–509 і приклад для кривої",
  115: "Кривые № 510–517|Криві № 510–517",
  130: "Предел последовательности|Границя послідовності",
  132: "Предел функции в точке|Границя функції в точці",
  134: "Раскрытие неопределённостей|Розкриття невизначеностей",
  135: "Тригонометрические пределы|Тригонометричні границі",
  137: "Степенные пределы|Степеневі границі",
  138: "Сравнение бесконечно малых|Порівняння нескінченно малих",
  172: "Теорема Лагранжа|Теорема Лагранжа",
  173: "Правило Лопиталя|Правило Лопіталя",
  176: "Формула Тейлора|Формула Тейлора",
  226: "Табличные интегралы|Табличні інтеграли",
  228: "Замена переменной|Заміна змінної",
  230: "Интегрирование по частям|Інтегрування частинами",
  231: "Рациональные дроби|Раціональні дроби",
  232: "Разложение на простые дроби|Розклад на прості дроби",
  233: "Интегралы с корнями|Інтеграли з коренями",
  234: "Дифференциальные биномы|Диференціальні біноми",
  235: "Тригонометрические подстановки|Тригонометричні підстановки",
  236: "Тригонометрические интегралы|Тригонометричні інтеграли",
};
export function Sources({
  part,
  supplement = false,
}: {
  part: number;
  supplement?: boolean;
}) {
  const { lesson, url } = useApp(),
    t = useText();
  const { lecture, workbook } = courseBooks(url);
  const l = lesson!,
    r = l.refs,
    links: Link[] = [];
  if (lecture === "functional") {
    const ch = chapterAt(lecture, r.lecture);
    links.push({
      book: lecture,
      page: ch.page,
      name:
        part === 1 ? t(ch.title) : t("Упражнения № |Вправи № ") + ch.exercises,
    });
    if (part === 3 && ch.hints)
      links.push({
        book: lecture,
        page: ch.hints,
        name: t("Выборочные ответы и указания|Вибрані відповіді та вказівки"),
        answer: true,
      });
  } else if (part === 1) {
    links.push({
      book: lecture,
      page: r.lecture,
      name: r.reading
        ? t("Лекция|Лекція") + " " + t(chapterAt(lecture, r.lecture).title)
        : t("Лекция|Лекція") +
          " " +
          l.lecture.split(" ")[0] +
          " · " +
          t(l.title),
    });
    for (const page of r.review)
      links.push({
        book: workbook,
        page,
        name: t(chapterAt(workbook, page).title),
      });
  } else if (part === 2) {
    if (r.example)
      links.push({
        book: workbook,
        page: r.example,
        name: "MATinTU.Pr2 · " + l.source.split(" ·")[0],
      });
    if (r.focus && r.focus.example !== r.example)
      links.push({
        book: workbook,
        page: r.focus.example,
        name: t(r.focus.title),
      });
    if (!r.focus)
      for (const page of r.work) {
        const ch = chapterAt(workbook, page);
        if (page !== r.example)
          links.push({ book: workbook, page, name: t(ch.title) });
      }
  } else {
    for (const page of supplement ? (r.supplement ?? []) : r.work) {
      const ch = chapterAt(workbook, page);
      const focus = supplement ? undefined : r.focus;
      links.push(
        {
          book: workbook,
          page: focus?.tasks ?? ch.tasks!,
          name: t(focus?.title ?? ch.title),
        },
        {
          book: workbook,
          page: focus?.answers ?? ch.answers!,
          answerOf: ch.page,
          answer: true,
          name: t("Ответы|Відповіді") + " · " + t(ch.title).split(" · ")[0],
        },
      );
    }
  }
  if (!supplement && lecture !== "functional") {
    const pages = part === 1 ? (r.reading ?? []) : part === 3 ? r.extra : [];
    for (const printed of pages) {
      const chapter = t(printedChapter(printed).title);
      const section = scanSections[printed];
      const title = section
        ? chapter.split(" · ")[0] + " · " + t(section)
        : chapter;
      links.push({
        book: "problems",
        page: spread(printed),
        printed,
        name: "Дубовик–Юрик · " + title,
      });
    }
    if (part === 3 && r.extra.length) {
      const printed =
        l.id === "sequences" ? 402 : printedChapter(r.extra[0]).solutions!;
      links.push({
        book: "problems",
        page: spread(printed),
        printed,
        name:
          "Дубовик–Юрик · " +
          t(
            printed === 402
              ? "Ответ № 283|Відповідь № 283"
              : "Ответы к главе|Відповіді до глави",
          ),
        answer: true,
      });
    }
  }
  if (!links.length) return null;
  return (
    <div className="readingLinks">
      <small>
        <LibraryBig />
        {t(
          lecture === "functional"
            ? "Сборник упражнений · укр.|Збірник вправ · укр."
            : [
                "",
                "Полная теория|Повна теорія",
                "Разборы в практикуме|Розбори у практикумі",
                "Задачи и ответы|Задачі й відповіді",
              ][part],
        )}{" "}
        · PDF
      </small>
      {links.map(({ book, page, printed, name, answer, answerOf }) => (
        <button
          type="button"
          className="readingLink"
          key={book + name + page}
          onClick={() =>
            read(book, page, answerOf, answerOf ? undefined : name)
          }
          aria-haspopup="dialog"
          title={t(books[book].title)}
        >
          {answer ? (
            <FileCheck2 />
          ) : part === 1 ? (
            <BookOpen />
          ) : (
            <NotebookPen />
          )}
          <span>{name}</span>
          <small>
            {t("с. ")}
            {printed ?? page}
          </small>
          <ArrowUpRight />
        </button>
      ))}
    </div>
  );
}
