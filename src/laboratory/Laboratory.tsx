import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ChartSpline,
  Grid2X2,
  MoveUpRight,
  Bookmark,
  FolderOpen,
  RotateCcw,
  ChevronDown,
  ArrowRight,
  Check,
  X,
  Trash2,
  Network,
  BookOpen,
  ArrowUpRight,
  ListOrdered,
  Plus,
  Minus,
} from "lucide-react";
import katex from "katex";
import { go, topics, useApp, useText } from "../app/model";
import { LiquidKey } from "../app/LiquidKey";
import { viewReady } from "../app/ready";
import { usePrefs } from "../app/preferences";
import {
  coefficients,
  exprOf,
  fields,
  fmt,
  formula,
  texMatrix,
} from "./expression";
import { dot, eye } from "./algebra";
import {
  analyze,
  curves,
  geometry,
  initial,
  initialView,
  layerLabels,
  methods,
  presetNames,
  presets,
  steps,
  study,
  tabs,
  areaTex,
  vecTex,
  type Experiment,
} from "./experiments";
import { Stage, Slider, Tool, type Props } from "./Stage";
import { cutLevel } from "./draw";
import "./laboratory.css";

function Tex({ value }: { value: string }) {
  const html = useMemo(
    () =>
      katex.renderToString(value, { throwOnError: false, strict: "ignore" }),
    [value],
  );
  return (
    <div className="benchTex" dangerouslySetInnerHTML={{ __html: html }} />
  );
}

function SurfaceMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="lucide"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M3 5Q12 12 3 19M21 5Q12 12 21 19M9 8Q12 12 9 20M15 8Q12 12 15 20" />
      <ellipse cx="12" cy="19" rx="9" ry="3" />
    </svg>
  );
}
function IntegralMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="lucide"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M5 19C5 22 10 23 11 17L13 7C14 1 19 2 19 5M6 12H18" />
    </svg>
  );
}
const tabIcons = [SurfaceMark, ChartSpline, Grid2X2, IntegralMark, MoveUpRight];
function Equation({ s, g, update }: Props) {
  const t = useText(),
    id = s.tab;
  const [raw, write] = useState(s.raw),
    [error, show] = useState(false);
  useEffect(() => {
    write(s.raw);
    show(false);
  }, [s.raw]);
  function apply() {
    try {
      if (id === 0)
        update({
          c: coefficients(raw),
          raw,
          base: raw,
          view: initialView,
          phase: 0,
        });
      else {
        formula(raw);
        update({ raw, view: initialView });
      }
      show(false);
    } catch {
      show(true);
    }
  }
  const title =
    id === 0
      ? "Уравнение|Рівняння"
      : id === 2
        ? "Матрица A|Матриця A"
        : id === 4
          ? "Координаты|Координати"
          : "Функция|Функція";
  return (
    <>
      <div className="benchLine">
        <h3>{t(title)}</h3>
        <label className="demoSelect">
          {t("Примеры|Приклади")}
          <ChevronDown />
          <select
            aria-label={t("Примеры|Приклади")}
            value=""
            onChange={(e) => {
              const p = initial(id, Number(e.target.value));
              update(p);
              write(p.raw);
              show(false);
            }}
          >
            <option value="" disabled>
              {t("Примеры|Приклади")}
            </option>
            {presets[id].map((item, i) => (
              <option key={item} value={i}>
                {t(presetNames[id][i] ?? item)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {id === 2 || id === 4 ? (
        <div className="matrixBlock">
          {id === 2 && (
            <div className="stripTabs">
              {[2, 3].map((n) => (
                <button
                  key={n}
                  aria-pressed={n === g.matrix.length}
                  onClick={() => {
                    const c = eye(n)
                      .map((r, i) => r.map((x, j) => g.matrix[i]?.[j] ?? x))
                      .flat();
                    update({ c, view: initialView });
                  }}
                >
                  {n} × {n}
                </button>
              ))}
            </div>
          )}
          <div
            className="entryGrid"
            style={{
              gridTemplateColumns:
                (id === 4 ? "18px " : "") +
                "repeat(" +
                (id === 4 ? 3 : g.matrix.length) +
                ", minmax(0,1fr))",
            }}
          >
            {s.c.map((x, i) => (
              <NumberBox
                key={i}
                index={i}
                x={x}
                vector={id === 4}
                change={(v) =>
                  update({ c: s.c.map((n, j) => (i === j ? v : n)) })
                }
              />
            ))}
          </div>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
        >
          <div className="exprEntry" data-error={error}>
            <textarea
              aria-label={t(title)}
              rows={raw.length > 25 ? 2 : 1}
              maxLength={160}
              spellCheck={false}
              autoComplete="off"
              value={raw}
              onChange={(e) => {
                show(false);
                write(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  apply();
                }
                if (e.key === "Escape") {
                  write(s.raw);
                  show(false);
                }
              }}
            />
            <LiquidKey
              type="submit"
              className="enterExpr primary"
              title={t("Построить|Побудувати")}
              aria-label={t("Построить|Побудувати")}
            >
              <ArrowRight />
            </LiquidKey>
          </div>
          {error ? (
            <div role="alert" className="benchError">
              {t(
                id === 0
                  ? "Введи уравнение второй степени с x, y, z. Например, x² + y² = z.|Введи рівняння другого степеня з x, y, z. Наприклад, x² + y² = z."
                  : "Проверь скобки и переменную x. Доступны sin, cos, tan, sqrt, abs, ln, exp, pi.|Перевір дужки та змінну x. Доступні sin, cos, tan, sqrt, abs, ln, exp, pi.",
              )}
            </div>
          ) : raw !== s.raw ? (
            <small>
              {t("Нажми Enter для построения|Натисни Enter для побудови")}
            </small>
          ) : null}
        </form>
      )}
    </>
  );
}
function NumberBox({
  index: i,
  x,
  change,
  vector,
}: {
  index: number;
  x: number;
  change: (v: number) => void;
  vector: boolean;
}) {
  const [draft, set] = useState<string | null>(null);
  return (
    <>
      {vector && i % 3 === 0 && <span>{i ? "b" : "a"}</span>}
      <input
        type="text"
        inputMode="decimal"
        className="scalar"
        aria-label={vector ? (i < 3 ? "a" : "b") + "xyz"[i % 3] : "A" + (i + 1)}
        value={draft ?? x}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const r = e.target.value.replace(",", ".");
          set(r);
          if (r && isFinite(Number(r)) && Math.abs(Number(r)) <= 100)
            change(+r);
        }}
        onBlur={() => set(null)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
    </>
  );
}
function Controls(props: Props) {
  const { s, g, f, update } = props;
  const t = useText();
  const [all, more] = useState(false);
  const tab = s.tab;
  const reset = () => {
    update(initial(tab));
    more(false);
  };
  function coefficient(i: number, v: number) {
    const c = s.c.map((n, j) => (i === j ? v : n));
    if (!c.slice(0, 6).some(Boolean)) return;
    update({ c, raw: exprOf(c) });
  }
  const visible = useMemo(
    () =>
      tab === 0 ? coefficients(s.base).flatMap((x, i) => (x ? [i] : [])) : [],
    [tab, s.base],
  );
  const current = s.c.flatMap((x, i) => (x || i === 9 ? [i] : []));

  const active = all
    ? s.c.map((_, i) => i)
    : Array.from(new Set([...visible, ...current])).sort((a, b) => a - b);
  const area = tab === 3 || (tab === 1 && s.layers[5]);
  const planeNames =
    s.phase === 1 ? "uvw" : s.phase ? "x′ y′ z′".split(" ") : "xyz";
  const layer = (i: number) => {
    let label = layerLabels[tab][i];
    if (tab === 2 && g.matrix.length === 3) {
      if (i > 0) return null;
      label = "Единичный куб|Одиничний куб";
    }
    return (
      <button
        className="layerRow soundSwitch"
        key={i}
        role="switch"
        aria-checked={s.layers[i]}
        onClick={() =>
          update({ layers: s.layers.map((x, j) => (i === j ? !x : x)) })
        }
      >
        {tab === 1 && (
          <span
            className="layerColor"
            aria-hidden="true"
            style={{
              background: [
                "#099d9d",
                "#9968cb",
                "#e47827",
                "#ac823a",
                "#cf4769",
                "#36b5bb",
                "#bc528c",
              ][i],
            }}
          />
        )}
        {t(label)}
        <i aria-hidden="true" />
      </button>
    );
  };
  return (
    <div className="benchControls">
      <section>
        <Equation {...props} />
      </section>
      {tab === 0 && (
        <section>
          <div className="benchLine">
            <h3>{t("Коэффициенты|Коефіцієнти")}</h3>
            <Tool
              title="Сбросить параметры|Скинути параметри"
              action={reset}
              cls="inlineButton"
            >
              <RotateCcw />
            </Tool>
          </div>
          {active.map((i) => (
            <Slider
              key={i}
              label={i === 9 ? "= c" : fields[i]}
              value={s.c[i]}
              min={-Math.max(10, Math.ceil(Math.abs(s.c[i])))}
              max={Math.max(10, Math.ceil(Math.abs(s.c[i])))}
              set={(v) => coefficient(i, v)}
            />
          ))}
          <button className="linkBench" onClick={() => more(!all)}>
            {all ? <Minus /> : <Plus />}
            {t(
              all
                ? "Скрыть нулевые|Сховати нульові"
                : "Все коэффициенты|Усі коефіцієнти",
            )}
          </button>
        </section>
      )}
      {tab !== 0 && tab !== 3 && (
        <section>
          <div className="benchLine">
            <h3>{t("Слои|Шари")}</h3>
            <Tool
              title="Сбросить параметры|Скинути параметри"
              action={reset}
              cls="inlineButton"
            >
              <RotateCcw />
            </Tool>
          </div>
          {layerLabels[tab].map((_, i) => layer(i))}
          {tab === 1 && s.layers[6] && (
            <Slider
              min={2}
              max={8}
              label="n"
              value={s.degree}
              step={1}
              set={(degree) => update({ degree: Math.round(degree) })}
            />
          )}
          {tab === 1 && (!isFinite(f.t[0]) || !isFinite(f.t[1])) && (
            <p className="benchError">
              {t(
                !isFinite(f.t[0])
                  ? "В точке x₀ функция не определена.|У точці x₀ функція не визначена."
                  : "В этой точке производная недоступна.|У цій точці похідна недоступна.",
              )}
            </p>
          )}
          {tab === 1 && (s.layers[3] || s.layers[4]) && (
            <p className="asideNote">
              {t(
                "Экстремумы и асимптоты оцениваются численно.|Екстремуми й асимптоти оцінюються чисельно.",
              )}
            </p>
          )}
        </section>
      )}
      {area && (
        <section>
          <div className="benchLine">
            <h3>{t("Границы|Межі")}</h3>
            <Tool
              title="Сбросить параметры|Скинути параметри"
              action={reset}
              cls="inlineButton"
            >
              <RotateCcw />
            </Tool>
          </div>
          {(["a", "b"] as const).map((name) => (
            <Slider
              key={name}
              min={-20}
              max={20}
              label={name}
              value={s[name]}
              set={(v) => update({ [name]: v })}
            />
          ))}
          {tab === 3 && (
            <>
              <div className="stripTabs">
                {methods.map((name, i) => (
                  <button
                    key={i}
                    aria-pressed={s.method === i}
                    onClick={() => update({ method: i })}
                  >
                    {t(name)}
                  </button>
                ))}
              </div>
              {layer(0)}
              {layer(1)}
            </>
          )}
          {!isFinite(f.area) && (
            <p className="benchError">
              {t(
                "Проверь границы и разрывы. Численная проверка не сошлась.|Перевір межі та розриви. Чисельна перевірка не збігається.",
              )}
            </p>
          )}
        </section>
      )}
      {tab === 0 ? (
        <section className="sectionSettings">
          {layer(0)}
          {s.layers[0] && (
            <>
              <div className="stripTabs">
                {[2, 1, 0].map((i) => (
                  <button
                    key={i}
                    aria-pressed={s.plane === i}
                    onClick={() => update({ plane: i })}
                  >
                    {[0, 1, 2]
                      .filter((j) => i !== j)
                      .map((j) => planeNames[j])
                      .join("")
                      .toUpperCase()}
                  </button>
                ))}
              </div>
              <Slider
                label={planeNames[s.plane]}
                value={s.cut}
                min={-1}
                max={1}
                step={0.01}
                readonly
                caption={fmt(cutLevel(s, g), 2)}
                set={(cut) => update({ cut })}
              />
            </>
          )}
          {layer(1)}
        </section>
      ) : (
        <section className="benchResults">
          <h3>{t("Вычисления|Обчислення")}</h3>
          {tab === 1 ? (
            <>
              <Tex
                value={
                  "f(x_0)=" + fmt(f.t[0]) + ",\\quad f'(x_0)=" + fmt(f.t[1])
                }
              />
              {s.layers[1] && <Tex value={"f''(x_0)=" + fmt(f.t[2] * 2)} />}
              {s.layers[6] && f.t.every(isFinite) && (
                <Tex value={"T_" + s.degree + "=" + f.poly} />
              )}
              {area && (
                <>
                  <Tex value={areaTex(s, f)} />
                  <Tex value={"S\\approx " + fmt(f.unsigned, 6)} />
                </>
              )}
            </>
          ) : tab === 3 ? (
            <>
              <Tex value={"S_{" + s.n + "}\\approx " + fmt(f.total, 6)} />
              <Tex
                value={
                  "\\left|I-S_n\\right|\\approx " +
                  fmt(Math.abs(f.area - f.total), 7)
                }
              />
            </>
          ) : tab === 2 ? (
            <>
              <Tex value={"\\operatorname{rank} A=" + g.gauss.rank} />
              {g.gauss.inverse ? (
                <Tex value={"A^{-1}=" + texMatrix(g.gauss.inverse)} />
              ) : (
                <p>{t("Обратной матрицы нет|Оберненої матриці немає")}</p>
              )}
            </>
          ) : (
            <>
              <Tex value={"a\\cdot b=" + fmt(dot(g.u, g.v))} />
              <Tex value={"a\\times b=" + vecTex(g.normal)} />
            </>
          )}
        </section>
      )}
    </div>
  );
}

function Dialog({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = useText();
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="benchTitle"
      className="benchDialog"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className="benchLine">
          <h2 id="benchTitle">{t(title)}</h2>
          <Tool title="Закрыть|Закрити" action={close}>
            <X />
          </Tool>
        </div>
        {children}
      </div>
    </dialog>
  );
}
const storage = "neuromath.lab.v1";
type Entry = { date: number; s: Experiment };
function load(): Entry[] {
  try {
    const list = JSON.parse(localStorage.getItem(storage) ?? "[]");
    return Array.isArray(list)
      ? list.filter((e) => Number.isInteger(e?.s?.tab) && tabs[e.s.tab])
      : [];
  } catch {
    return [];
  }
}
const initialSet = tabs.map((_, i) => initial(i));
let workspace = initialSet;
let selected = 0;
const solution = "Решение по шагам|Розв’язання за кроками",
  studyLabel = "Изучить|Вивчити",
  folder = "Мои опыты|Мої досліди";
export default function Laboratory() {
  const t = useText(),
    quality = usePrefs((p) => p.quality);
  const lang = useApp((a) => a.lang);
  const [tab, choose] = useState(selected);
  const [list, assign] = useState(workspace);
  const [book, store] = useState(load);
  const [modal, open] = useState("");
  const [saved, notice] = useState("");
  const [epoch, increment] = useState(0);
  const s = list[tab];
  const update = (patch: Partial<Experiment>) =>
    assign((prev) =>
      prev.map((item, i) => (i === tab ? { ...item, ...patch } : item)),
    );
  useEffect(() => {
    workspace = list;
    selected = tab;
  }, [list, tab]);
  const g = useMemo(
    () => geometry(s, quality === "eco" ? 0.67 : quality === "high" ? 1.25 : 1),
    [tab, s.c, quality],
  );
  const data = useMemo(() => analyze(s), [tab, s.raw, s.a, s.b, s.layers[5]]);
  const f = useMemo(
    () => curves(s, data),
    [data, s.x, s.method, s.n, s.degree],
  );
  const props = { s, g, f, update };
  useEffect(() => {
    viewReady();
  }, []);
  useEffect(() => {
    if (!saved) return;
    const id = setTimeout(() => notice(""), 2200);
    return () => clearTimeout(id);
  }, [saved]);
  function commit(next: Entry[]) {
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      store(next);
      return true;
    } catch {
      notice("Нет места в браузере|Немає місця в браузері");
      return false;
    }
  }
  function save() {
    const entries = book.filter(
      (e) => JSON.stringify(e.s) !== JSON.stringify(s),
    );
    if (commit([{ date: Date.now(), s }, ...entries]))
      notice("Сохранено|Збережено");
  }
  function loadItem(item: Experiment) {
    assign((prev) => prev.map((entry, i) => (i === item.tab ? item : entry)));
    choose(item.tab);
    increment((n) => n + 1);
    open("");
  }
  const result =
    tab === 0
      ? g.q.equation
      : tab === 1
        ? "f(x)=" + f.fn.tex
        : tab === 2
          ? "\\det A=" + fmt(g.gauss.det)
          : tab === 3
            ? areaTex(s, f)
            : isFinite(g.angle)
              ? "\\varphi\\approx " + fmt(g.angle, 2) + "^\\circ"
              : "";
  const heading = [
    g.q.name,
    "График функции|Графік функції",
    "Линейное преобразование|Лінійне перетворення",
    "Сумма Римана|Сума Рімана",
    "Векторы в пространстве|Вектори у просторі",
  ][tab];
  const axis =
    s.phase === 1 ? "uvw"[s.plane] : "xyz"[s.plane] + (s.phase ? "′" : "");
  const lessons = study(s);
  function close() {
    open("");
  }
  return (
    <div className="workbench">
      <div className="benchHead">
        <h1>
          <svg viewBox="0 0 22 22" fill="currentColor" aria-hidden>
            <path
              d="M7 1h8v2h-1v6h2v3h2v3h2v6H2v-6h2v-3h2V9h2V3H7zm3 2v7H8v3H6v3H4v3h14v-3h-2v-3h-2v-3h-2V3z"
              fillRule="evenodd"
            />
            <path d="M9 13h4v2h2v2h2v2H5v-2h2v-2h2z" opacity=".54" />
            <path d="M17 4h2v2h-2zM4 6h2v2H4z" />
          </svg>
          {t("Лаборатория|Лабораторія")}
        </h1>
        <nav className="benchTabs" aria-label={t("Инструменты|Інструменти")}>
          {tabs.map((name, i) => {
            const Icon = tabIcons[i];
            return (
              <button
                key={i}
                title={t(name)}
                aria-label={t(name)}
                aria-pressed={tab === i}
                onClick={() => choose(i)}
              >
                <Icon />
                <span>{t(name)}</span>
              </button>
            );
          })}
        </nav>
        <div className="benchBook">
          <button
            className="storeBench"
            onClick={save}
            title={t("Сохранить|Зберегти")}
            aria-label={t("Сохранить|Зберегти")}
          >
            {saved ? <Check /> : <Bookmark />}
            <span>{t("Сохранить|Зберегти")}</span>
          </button>
          <Tool title={folder} action={() => open(folder)}>
            <FolderOpen />
            {book.length > 0 && <b>{book.length}</b>}
          </Tool>
          {saved && <span role="status">{t(saved)}</span>}
        </div>
      </div>
      <div className="benchBody" key={tab + "-" + epoch}>
        <Controls {...props} />
        <div className="benchSpace">
          <Stage {...props} heading={heading} result={<Tex value={result} />}>
            {tab === 0 && s.layers[0] && (
              <div className="legendCut">
                <i />
                {axis} = {fmt(cutLevel(s, g), 2)}
              </div>
            )}
          </Stage>
          <div className="benchFoot">
            <button onClick={() => open(solution)}>
              <ListOrdered />
              {t(solution)}
              <ArrowUpRight />
            </button>
            <button onClick={() => open(studyLabel)}>
              <BookOpen />
              {t(studyLabel)}
              <ArrowUpRight />
            </button>
          </div>
        </div>
      </div>
      {modal && (
        <Dialog title={modal} close={close}>
          {modal === solution ? (
            steps(s, g, f).map(([title, formula, note], i) => (
              <section key={i} className="benchStep">
                <h3>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {t(title)}
                </h3>
                {formula && <Tex value={formula} />}
                {note && <p>{t(note)}</p>}
              </section>
            ))
          ) : modal === studyLabel ? (
            <div className="benchResources">
              <button
                onClick={() => {
                  history.pushState(
                    { from: "/lab" },
                    "",
                    "/map?topic=" + lessons[0].split("/")[2],
                  );
                  go(location.pathname);
                }}
              >
                <Network />
                {t("Путь на карте знаний|Шлях на карті знань")}
                <ArrowUpRight />
              </button>
              {lessons.map((path) => {
                const i = path.lastIndexOf("/"),
                  topic = topics[path.slice(0, i)],
                  lesson = topic.lessons.find(
                    (l) => l.id === path.slice(i + 1),
                  )!;
                return (
                  <button onClick={() => go(path)} key={path}>
                    <BookOpen />
                    <span>
                      <small>{t(topic.title)}</small>
                      {t(lesson.title)}
                    </span>
                    <ArrowRight />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="benchResources">
              <p>
                {t(
                  "Опыты хранятся в этом браузере.|Досліди зберігаються в цьому браузері.",
                )}
              </p>
              {!book.length && (
                <p>
                  {t(
                    "Пока пусто. Нажми «Сохранить», чтобы вернуться к своей модели.|Поки порожньо. Натисни «Зберегти», щоб повернутися до своєї моделі.",
                  )}
                </p>
              )}
              {book.map(({ s: item, date }) => (
                <div key={date}>
                  <button onClick={() => loadItem(item)}>
                    <span>
                      <small>
                        {t(tabs[item.tab])} ·{" "}
                        {new Date(date).toLocaleString(lang)}
                      </small>
                      {item.tab === 2 || item.tab === 4
                        ? item.c.join("  ")
                        : item.raw}
                    </span>
                    <ArrowRight />
                  </button>
                  <Tool
                    title="Удалить|Видалити"
                    action={() => commit(book.filter((e) => e.date !== date))}
                  >
                    <Trash2 />
                  </Tool>
                </div>
              ))}
            </div>
          )}
        </Dialog>
      )}
    </div>
  );
}
