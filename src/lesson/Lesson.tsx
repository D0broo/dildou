import { useQuietMotion } from "../app/preferences";
import { Sources } from "../sources/Links";
import { LiquidKey, LiquidSurface } from "../app/LiquidKey";
import { viewReady } from "../app/ready";
import { KeyIcon } from "../app/KeyIcon";
import { openPart, type Launch } from "./Impulse";
import { Neuron } from "../graph/Neuron";
import { PixelReveal } from "../app/PixelReveal";
import "./reader.css";
import {
  memo,
  useCallback,
  useLayoutEffect,
  useRef,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import katex from "katex";
import {
  ArrowUpRight,
  Box,
  ChartSpline,
  Expand,
  Lightbulb,
  RotateCcw,
  ChevronDown,
} from "lucide-react";
import { type Lesson, openSurface, useApp, useText } from "../app/model";
const Formula = memo(function Formula({ value }: { value: string }) {
  return (
    <div
      className="formula"
      dangerouslySetInnerHTML={{
        __html: katex.renderToString(value, {
          displayMode: true,
          throwOnError: true,
        }),
      }}
    />
  );
});
function Copy({ lines }: { lines: string[] }) {
  const t = useText();
  return lines.map((x, i) =>
    x.startsWith("$") ? (
      <Formula value={x.slice(1)} key={i} />
    ) : (
      <p key={i}>{t(x)}</p>
    ),
  );
}
function More({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details>
      <summary className="liquidKey">
        <LiquidSurface />
        <ChevronDown />
        {useText()(label)}
      </summary>
      {children}
    </details>
  );
}
function Diagram() {
  const t = useText();
  const [e, set] = useState(1.6);
  const d = e / 4;
  return (
    <figure>
      <figcaption>
        {t(
          "Сужай полосу допустимой ошибки для прямой из задачи 3.1.|Звужуй смугу допустимої похибки для прямої із задачі 3.1.",
        )}
      </figcaption>
      <svg
        viewBox="0 0 400 194"
        role="img"
        aria-label={t("Окрестность точки на прямой|Окіл точки на прямій")}
      >
        <rect
          x="28"
          y={92 - e * 32}
          width="350"
          height={64 * e}
          fill="#03a9ed22"
        />
        <rect
          y="10"
          x={200 - d * 200}
          width={400 * d}
          height="160"
          fill="#0da6ef24"
        />
        <path
          d="M28 10V170H378 M28 92H378 M200 10V170"
          stroke="#8597a0"
          strokeDasharray="4 4"
          fill="none"
        />
        <path d="M75 172L325 12" stroke="#00a8eb" strokeWidth="3" />
        <circle
          cx="200"
          cy="92"
          r="5"
          stroke="#111"
          strokeWidth="2"
          fill="white"
        />
        <text x="8" y="97">
          9
        </text>
        <text x="196" y="189">
          2
        </text>
        <text x="239" y="27">
          4x + 1
        </text>
        <text x="381" y="174">
          x
        </text>
        <text x="10" y="16">
          y
        </text>
      </svg>
      <label>
        <input
          aria-label="ε"
          type="range"
          min="0.1"
          max="2.4"
          step=".1"
          value={e}
          onChange={(ev) => set(Number(ev.target.value))}
        />
        <Formula
          value={
            "\\varepsilon=" + e + ",\\quad \\delta=" + Number(d.toFixed(3))
          }
        />
      </label>
    </figure>
  );
}
function Walk({ l }: { l: Lesson }) {
  const t = useText();
  const [selected, choose] = useState(0);
  const [progress, save] = useState<number[]>([]);
  const n = progress[selected] ?? 0;
  function set(stage: number) {
    save((previous) => {
      const next = [...previous];
      next[selected] = stage;
      return next;
    });
  }
  const extra = l.examples[selected - 1];
  const task = extra ?? l;
  const steps = extra
    ? extra.working.map(([title, line]): [string, string, string] => [
        title,
        line,
        "",
      ])
    : l.steps;
  const last = steps.length + 1;
  return (
    <>
      <div
        className="exampleTabs"
        role="group"
        aria-label={t("Выбор примера|Вибір прикладу")}
      >
        <small>{t("Примеры|Приклади")}</small>
        {[l, ...l.examples].map((item, i) => (
          <LiquidKey
            key={i}
            aria-pressed={selected === i}
            aria-label={t("Пример|Приклад") + " " + (i + 1)}
            title={t(item.goal)}
            onClick={() => choose(i)}
          >
            {String(i + 1).padStart(2, "0")}
          </LiquidKey>
        ))}
      </div>
      <div className="walk" key={selected}>
        <div className="walkHead">
          <small>
            {!extra && l.source
              ? "MATinTU.Pr2 · " + l.source
              : t("Учебный пример|Навчальний приклад")}
          </small>
          <span className="segments">
            {Array.from({ length: last + 1 }, (_, i) => (
              <i data-on={i < n} key={i} />
            ))}
          </span>
        </div>
        <p>{t(task.goal)}</p>
        <Formula value={task.problem} />
        {l.id === "surfaces" && (
          <LiquidKey
            className="showSurface"
            onClick={() => openSurface(selected)}
            aria-haspopup="dialog"
          >
            <Box />
            {t("Показать в 3D|Показати в 3D")}
          </LiquidKey>
        )}
        <div aria-live="polite">
          {n > 0 && (
            <p className="hint">
              <PixelReveal compact />
              <Lightbulb />
              {t(task.hint)}
            </p>
          )}
          {steps.slice(0, Math.max(0, n - 1)).map(([title, f, why], i) => (
            <div className="step" key={i}>
              <PixelReveal compact />
              <b>
                {t("Шаг|Крок")} {i + 1}
                {title && " · " + t(title)}
              </b>
              <Formula value={f} />
              {why && (
                <More label="Почему мы так сделали?|Чому ми так зробили?">
                  <p>{t(why)}</p>
                </More>
              )}
            </div>
          ))}
          {n > last && (
            <div className="result">
              <PixelReveal compact />
              <b>{t("Ответ|Відповідь")}</b>
              <Formula value={task.answer} />
            </div>
          )}
        </div>
        <div className="flex items-center gap-4 mt-5">
          {n <= last && (
            <LiquidKey className="primary" onClick={() => set(n + 1)}>
              {!n
                ? t("Подсказка|Підказка")
                : n === last
                  ? t("Ответ|Відповідь")
                  : t("Шаг|Крок") + " " + n}
              <KeyIcon name="arrow" />
            </LiquidKey>
          )}
          {n > 0 && (
            <LiquidKey
              className="walkReset"
              aria-label={t("Сначала|Спочатку")}
              onClick={() => set(0)}
            >
              <RotateCcw />
            </LiquidKey>
          )}
        </div>
      </div>
    </>
  );
}
const structures = [
  [
    "0010000100010",
    "1010000100100",
    "0110000100101",
    "0011001011100",
    "0001011010000",
    "1101110110010",
    "0010011100111",
    "0000001111100",
    "0000011100000",
    "0000011000000",
    "0000010000000",
    "0000110000000",
    "0000100000000",
  ],
  [
    "0000001000000",
    "0010001000100",
    "0001111111000",
    "0011111111100",
    "0011100011100",
    "0011000001100",
    "1111001001111",
    "0011000001100",
    "0011100011100",
    "0011111111100",
    "0001111111000",
    "0010001000100",
    "0000001000000",
  ],
  [
    "0000000000000",
    "0000000000010",
    "0000000000111",
    "0000000001110",
    "0000000101100",
    "0000001110000",
    "0000011100000",
    "0001001000000",
    "0011100000000",
    "0111000000000",
    "1110000000000",
    "0100000000000",
    "0000000000000",
  ],
  [
    "0000000000000",
    "0000000000111",
    "0000000110011",
    "0000011100000",
    "0000010000000",
    "0000110000110",
    "1111101100110",
    "0000110000000",
    "0000010000000",
    "0000011100000",
    "0000000110011",
    "0000000000111",
    "0000000000000",
  ],
];
function StructureIcon({ part }: { part: number }) {
  return (
    <svg
      className="structureIcon"
      aria-hidden
      viewBox="0 0 26 26"
      fill="currentColor"
    >
      {structures[part].map((row, y) =>
        Array.from(
          row,
          (pixel, x) =>
            pixel === "1" && (
              <rect
                key={x + "-" + y}
                x={x * 2}
                y={y * 2}
                width="1.92"
                height="1.92"
              />
            ),
        ),
      )}
    </svg>
  );
}
export function Reader({ turn }: { turn: (path: string) => void }) {
  const { lesson, topic, url } = useApp(),
    t = useText(),
    l = lesson!,
    list = topic!.lessons,
    i = list.indexOf(l),
    next = list[i + 1];
  useEffect(viewReady, []);
  const [active, mark] = useState(-1);
  const quiet = useQuietMotion();
  const [visited, visit] = useState<number[]>([]);
  const panel = useApp((state) => state.panel);
  const open = active >= 0;
  const reader = useRef<HTMLDivElement>(null);
  const launch = useRef<Launch | null>(null);
  const select = useCallback(
    (j: number, origin?: [number, number]) => {
      if (j !== active)
        launch.current =
          j < 0
            ? null
            : {
                before: reader
                  .current!.querySelector(".anatomy")!
                  .getBoundingClientRect(),
                origin,
              };
      if (j >= 0) visit((prev) => (prev.includes(j) ? prev : [...prev, j]));
      mark(j);
      reader.current
        ?.querySelector(".study")
        ?.scrollTo({ top: 0, behavior: "instant" });
      reader.current
        ?.querySelector(".workspace")
        ?.scrollTo({ top: 0, behavior: "instant" });
    },
    [active],
  );
  useLayoutEffect(() => {
    const start = launch.current;
    launch.current = null;
    if (!start || active < 0 || quiet) return;
    return openPart(reader.current!, active, start);
  }, [active, quiet]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape" && !panel && open) {
        e.preventDefault();
        select(-1);
      }
    }
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [open, panel, select]);
  const names = [
    "Пререквизиты|Передумови",
    "Теория|Теорія",
    "Разбор задачи|Розбір задачі",
    "Практика|Практика",
  ];
  const parts = ["Дендриты|Дендрити", "Сома", "Аксон", "Синапсы|Синапси"];
  const tabs = ["База", "Теория|Теорія", "Разбор|Розбір", "Задачи|Задачі"];
  function heading(j: number) {
    return (
      <div id={"part" + j} className="heading">
        <small>
          0{j + 1} / {t(parts[j])}
        </small>
        <h2>{t(names[j])}</h2>
      </div>
    );
  }
  return (
    <div ref={reader} className="reader wrap" data-open={open}>
      <article>
        <div className="lessonTitle">
          <div>
            <small>
              {t("Урок")} 0{i + 1} / 0{list.length}　·　
              {t(
                url.startsWith("/functional/")
                  ? "Глава|Розділ"
                  : "Лекция|Лекція",
              )}{" "}
              {l.lecture}
            </small>
            <h1 data-long={t(l.title).length > 46}>{t(l.title)}</h1>
          </div>
          <LiquidKey
            className="showSurface primary"
            title={t("Открыть визуализацию|Відкрити візуалізацію")}
            aria-haspopup="dialog"
            onClick={() => openSurface()}
          >
            {[
              "surfaces",
              "forms",
              "plane",
              "cross",
              "intersection",
              "principal-axes",
            ].includes(l.id) ? (
              <>
                <Box />
                3D-модель
              </>
            ) : (
              <>
                <ChartSpline />
                {t("Визуализация|Візуалізація")}
              </>
            )}
          </LiquidKey>
          <div
            className="chapterNav"
            role="group"
            aria-label={t("Выбор урока|Вибір уроку")}
          >
            <LiquidKey
              disabled={!i}
              aria-label={t("Предыдущий урок|Попередній урок")}
              onClick={() => turn(url + "/" + list[i - 1].id)}
            >
              <KeyIcon name="back" />
            </LiquidKey>
            {list.map((item, j) => (
              <LiquidKey
                key={item.id}
                title={t(item.title)}
                aria-current={j === i ? "page" : undefined}
                onClick={() => turn(url + "/" + item.id)}
              >
                {String(j + 1).padStart(2, "0")}
              </LiquidKey>
            ))}
            <LiquidKey
              disabled={!next}
              aria-label={t("Следующий урок|Наступний урок")}
              onClick={() => turn(url + "/" + next.id)}
            >
              <KeyIcon name="arrow" />
            </LiquidKey>
          </div>
        </div>
        <div className="workspace">
          <div className="bio">
            {open && (
              <LiquidKey
                className="expandBio"
                aria-label={t("Весь нейрон|Увесь нейрон")}
                onClick={() => select(-1)}
              >
                <Expand />
                <span>{t("Весь нейрон|Увесь нейрон")}</span>
              </LiquidKey>
            )}
            <div className="model">
              <div className="specimen">
                <Neuron
                  index={i}
                  part={active}
                  onPick={select}
                  paused={!!panel}
                />
              </div>
              {names.map((name, j) => (
                <button
                  className={"pin pin" + j}
                  key={j}
                  aria-pressed={active === j}
                  onClick={() => select(j)}
                  aria-controls={"part" + j}
                  title={t(name)}
                >
                  <span className="pinFace liquidKey">
                    <LiquidSurface />
                    <span className="pinStamp">
                      <StructureIcon part={j} />
                    </span>
                    <span className="pinText">
                      <small>
                        <b>0{j + 1}</b> {t(parts[j])}
                      </small>
                      <strong>{t(name)}</strong>
                    </span>
                    <span className="tabText">{t(tabs[j])}</span>
                    <ArrowUpRight />
                  </span>
                </button>
              ))}
            </div>
            {!open && (
              <div className="invitation">
                <span />
                {t("Выберите часть нейрона|Виберіть частину нейрона")}
                <span />
              </div>
            )}
          </div>
          <div
            className="study"
            role="region"
            aria-labelledby={open ? "part" + active : undefined}
            tabIndex={0}
            hidden={!open}
          >
            <section hidden={active !== 0}>
              {heading(0)}
              <p>{t(l.base)}</p>
              {i > 0 ? (
                <LiquidKey
                  className="link"
                  onClick={() => turn(url + "/" + list[i - 1].id)}
                >
                  {t(list[i - 1].title)} <KeyIcon name="arrow" />
                </LiquidKey>
              ) : l.id === "function" ? (
                <More label="Повторить функции и окрестности|Повторити функції та околи">
                  <Formula value="x \in U_\delta(a) \iff |x-a| < \delta" />
                  <p>
                    {t(
                      "Аргумент выбирают из области определения. В проколотой окрестности исключают сам центр.|Аргумент вибирають з області визначення. У проколотому околі виключають сам центр.",
                    )}
                  </p>
                </More>
              ) : null}
            </section>
            <section hidden={active !== 1}>
              {heading(1)}
              {visited.includes(1) && (
                <>
                  <div className="concept">
                    <Copy lines={l.theory} />
                  </div>
                  <div className="caution">
                    <small>
                      <Lightbulb />
                      {t("На что обратить внимание|На що звернути увагу")}
                    </small>
                    <p>{t(l.caution)}</p>
                  </div>
                  {l.id === "function" && <Diagram />}
                  <More label={l.detailTitle}>
                    <Copy lines={l.proof} />
                  </More>
                  <Sources part={1} />
                </>
              )}
            </section>
            <section hidden={active !== 2}>
              {heading(2)}
              {visited.includes(2) && (
                <>
                  <Walk l={l} />
                  <Sources part={2} />
                </>
              )}
            </section>
            <section hidden={active !== 3}>
              {heading(3)}
              {visited.includes(3) && (
                <>
                  {l.practice.map(([ref, f, a, why], j) => (
                    <div key={j} className="practice">
                      <small>
                        {String(j + 1).padStart(2, "0")} /{" "}
                        {String(l.practice.length).padStart(2, "0")}　·　
                        {ref.includes("|")
                          ? t("Самопроверка|Самоперевірка")
                          : (ref.startsWith("№")
                              ? "Дубовик–Юрик"
                              : "MATinTU.Pr2") +
                            " · " +
                            ref}
                      </small>
                      <p>
                        {ref.includes("|")
                          ? t(ref)
                          : l.id === "sides"
                            ? t(l.goal)
                            : t("Вычисли предел|Обчисли границю")}
                      </p>
                      <Formula value={f} />
                      <More label="Показать решение|Показати розв’язання">
                        <p>{t(why)}</p>
                        <Formula value={a} />
                      </More>
                    </div>
                  ))}
                  <Sources part={3} />
                  {l.refs.supplement && (
                    <More label="Повторение основ · PDF|Повторення основ · PDF">
                      <Sources part={3} supplement />
                    </More>
                  )}
                </>
              )}
            </section>
            {open && (
              <LiquidKey
                className="primary advance"
                onClick={() =>
                  active === 3
                    ? turn(next ? url + "/" + next.id : url)
                    : select(active + 1)
                }
              >
                {active === 3
                  ? next
                    ? t(next.title)
                    : t("К карте уроков|До карти уроків")
                  : t(names[active + 1])}
                <KeyIcon name="arrow" />
              </LiquidKey>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
