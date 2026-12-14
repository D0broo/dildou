import { useLayoutEffect, useRef, useState } from "react";
import katex from "katex";
import {
  ChevronDown,
  Layers,
  Move,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Scan,
} from "lucide-react";
import { LiquidKey } from "../../app/LiquidKey";
import { LabHeader } from "../labs/LabHeader";
import { useApp, useText } from "../../app/model";
import {
  equation,
  examples,
  shapes,
  slice,
  start,
  title,
  type Shape,
  type Model,
} from "./quadrics";
import { makePlot } from "./plot";
import "./surfaces.css";

const icons: Record<Shape, string> = {
  waist:
    "M4 5C12 13 12 19 4 27 M28 5C20 13 20 19 28 27 M4 5a12 3 0 1 0 24 0a12 3 0 1 0-24 0 M4 27a12 3 0 1 0 24 0a12 3 0 1 0-24 0 M10 16a6 2 0 1 0 12 0a6 2 0 1 0-12 0",
  ellipsoid:
    "M2 16a14 11 0 1 0 28 0a14 11 0 1 0-28 0 M2 16a14 4 0 1 0 28 0a14 4 0 1 0-28 0 M16 5a6 11 0 1 0 0 22a6 11 0 1 0 0-22",
  shells:
    "M4 5Q16 22 28 5 M4 5a12 3 0 1 0 24 0a12 3 0 1 0-24 0 M4 27Q16 10 28 27 M4 27a12 3 0 1 0 24 0a12 3 0 1 0-24 0",
  cone: "M5 5L27 27 M27 5L5 27 M5 5a11 3 0 1 0 22 0a11 3 0 1 0-22 0 M5 27a11 3 0 1 0 22 0a11 3 0 1 0-22 0",
  bowl: "M3 8Q16 48 29 8 M3 8a13 4 0 1 0 26 0a13 4 0 1 0-26 0 M8 19a8 3 0 1 0 16 0a8 3 0 1 0-16 0 M16 28Q21 26 22 12",
  saddle:
    "M2 7Q16 23 30 7 L26 23Q16 30 6 23Z M2 7Q16 0 30 7 M6 23Q16 5 26 23 M16 5V26",
  cylinder:
    "M5 6V26M27 6V26 M5 6a11 4 0 1 0 22 0a11 4 0 1 0-22 0 M5 26a11 4 0 1 0 22 0a11 4 0 1 0-22 0 M5 16q11 7 22 0",
};
const kinds = Object.keys(shapes) as Shape[];
const observations: Record<Shape, string> = {
  waist:
    "Самое узкое сечение проходит на высоте h = 0. Сдвинь плоскость в любую сторону и сравни размеры.|Найвужчий переріз проходить на висоті h = 0. Посунь площину в будь-який бік і порівняй розміри.",
  ellipsoid:
    "При h = 0 сечение самое большое. При h = c или h = −c оно сжимается в точку.|За h = 0 переріз найбільший. За h = c або h = −c він стискається в точку.",
  shells:
    "Между высотами −c и c плоскость проходит в зазоре между двумя частями поверхности.|Між висотами −c і c площина проходить у проміжку між двома частинами поверхні.",
  cone: "При h = 0 плоскость проходит через вершину. Сравни сечения на высотах 1 и 2.|За h = 0 площина проходить через вершину. Порівняй перерізи на висотах 1 і 2.",
  bowl: "Вершина лежит при h = 0. Выше неё сечение расширяется, ниже вершины точек нет.|Вершина лежить на висоті h = 0. Вище неї переріз розширюється, нижче вершини точок немає.",
  saddle:
    "При h = 0 получаются две прямые. Измени знак h и проследи, как поворачиваются ветви гиперболы.|За h = 0 утворюються дві прямі. Зміни знак h і простеж, як повертаються гілки гіперболи.",
  cylinder:
    "В уравнении нет z. При любой высоте форма и размеры сечения одинаковы.|У рівнянні немає z. За будь-якої висоти форма й розміри перерізу однакові.",
};
function Slider({
  name,
  value,
  onChange,
}: {
  name: "a" | "b" | "c" | "h";
  value: number;
  onChange: (v: number) => void;
}) {
  const t = useText();
  const [edit, draft] = useState<string | null>(null);
  const min = name === "h" ? -6 : 0.5,
    max = name === "h" ? 6 : 5;
  const label = name === "h" ? t("Высота h|Висота h") : t("Параметр ") + name;
  function commit() {
    if (edit !== null && edit.trim() && Number.isFinite(Number(edit))) {
      onChange(
        Math.round(Math.max(min, Math.min(max, Number(edit))) * 10) / 10,
      );
    }
    draft(null);
  }
  return (
    <div className="quadSlider" data-variable={name}>
      <label htmlFor={"range-" + name}>{name}</label>
      <input
        id={"range-" + name}
        type="range"
        min={min}
        max={max}
        step={0.1}
        value={value}
        aria-label={label}
        style={{
          backgroundSize: (100 * (value - min)) / (max - min) + "% 100%",
        }}
        onChange={(e) => onChange(e.currentTarget.valueAsNumber)}
      />
      <input
        type="number"
        min={min}
        max={max}
        step="0.1"
        value={edit ?? value}
        aria-label={t("Значение |Значення ") + name}
        onFocus={(e) => e.target.select()}
        onBlur={commit}
        onChange={(e) => {
          const x = e.target.valueAsNumber;
          draft(e.target.value);
          if (
            x >= min &&
            x <= max &&
            Math.abs(x * 10 - Math.round(x * 10)) < 1e-7
          )
            onChange(x);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
    </div>
  );
}

function Section({ m }: { m: Model }) {
  const t = useText();
  const { shape, rx, ry, k } = slice(m);
  const fmt = (x: number) => String(Number(x.toFixed(3)));
  const relation = [rx, ry].every((v) => Math.abs(Number(fmt(v)) - v) < 1e-10)
    ? " = "
    : " ≈ ";
  const name = t(
    {
      empty: "Сечения нет|Перерізу немає",
      point: "Точка|Точка",
      ellipse: "Эллипс|Еліпс",
      circle: "Окружность|Коло",
      lines: "Две прямые|Дві прямі",
      hyperbola: "Гипербола|Гіпербола",
    }[shape],
  );
  const info = {
    empty:
      m.kind === "bowl"
        ? "h < 0"
        : m.kind === "ellipsoid"
          ? "|h| > c"
          : "|h| < c",
    point: "(0, 0, " + m.h + ")",
    ellipse: t("Полуоси|Півосі") + relation + fmt(rx) + t(" и | і ") + fmt(ry),
    circle: t("Радиус|Радіус") + relation + fmt(rx),
    lines: "y = ±(" + m.b + "/" + m.a + ")x",
    hyperbola: t("Ветви вдоль |Гілки вздовж ") + (k > 0 ? "x" : "y"),
  }[shape];
  const scale = 28 / Math.max(m.a, m.b, rx, ry);
  const x = (shape === "lines" ? m.a : rx) * scale,
    y = (shape === "lines" ? m.b : ry) * scale;
  return (
    <div className="sliceReadout" role="status">
      <svg
        aria-hidden
        viewBox="-38 -33 76 66"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
      >
        <path d="M-37 0H37 M0 -32V32" stroke="#9baeba" strokeWidth="1" />
        {(shape === "ellipse" || shape === "circle") && (
          <ellipse rx={x} ry={y} />
        )}
        {shape === "point" && <circle r="3" fill="currentColor" />}
        {shape === "lines" && (
          <path
            d={["M", -x, -y, "L", x, y, "M", -x, y, "L", x, -y].join(" ")}
          />
        )}
        {shape === "hyperbola" &&
          [-1, 1].map((sign) => (
            <polyline
              key={sign}
              points={Array.from({ length: 41 }, (_, i) => {
                const v = (i - 20) / 20,
                  u = sign * Math.hypot(v, Math.sqrt(Math.abs(k)));
                const unit =
                  28 /
                  (Math.max(m.a, m.b) * Math.hypot(1, Math.sqrt(Math.abs(k))));
                return (
                  unit * m.a * (k > 0 ? u : v) +
                  "," +
                  unit * m.b * (k > 0 ? v : u)
                );
              }).join(" ")}
            />
          ))}
      </svg>
      <div>
        <strong>{name}</strong>
        <span>{info}</span>
      </div>
    </div>
  );
}

export default function SurfaceLab() {
  const t = useText();
  const initial = useApp((s) => s.surfaceExample);
  const [m, set] = useState(examples[initial] ?? start);
  const [cut, show] = useState(true);
  const [spin, play] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const plot = useRef<ReturnType<typeof makePlot> | null>(null);
  useLayoutEffect(() => {
    const scene = makePlot(canvas.current!, m, cut);
    plot.current = scene;
    return () => {
      scene.dispose();
      plot.current = null;
    };
  }, []);
  useLayoutEffect(() => plot.current?.update(m, cut), [m, cut]);
  useLayoutEffect(() => plot.current?.rotate(spin), [spin]);
  function restore(model: Model) {
    play(false);
    show(true);
    set(model);
    plot.current?.reset();
  }
  const tip = t("Тяните для вращения|Тягніть для обертання");
  const spinHint = spin
    ? t("Остановить вращение|Зупинити обертання")
    : t("Автовращение|Автообертання");
  const top = t("Вид сверху|Вигляд згори");
  const home = t("Вернуть исходный ракурс|Повернути початковий ракурс");
  const slider = (name: "a" | "b" | "c" | "h") => (
    <Slider
      name={name}
      key={name}
      value={m[name]}
      onChange={(v) => set((prev) => ({ ...prev, [name]: v }))}
    />
  );
  return (
    <div className="quadLab">
      <LabHeader space />
      <div className="quadStage">
        <div className="quadTitle">
          <span>{t(title(m))}</span>
          <ChevronDown />
          <select
            value={m.kind}
            aria-label={t("Поверхность|Поверхня")}
            onChange={(e) => set({ ...m, kind: e.target.value as Shape })}
          >
            {kinds.map((k) => (
              <option key={k} value={k}>
                {t(shapes[k])}
              </option>
            ))}
          </select>
        </div>
        <div className="quadPlot">
          <canvas
            className="quadCanvas"
            ref={canvas}
            tabIndex={0}
            aria-label={
              t(title(m)) +
              ". " +
              tip +
              ". " +
              t(
                "Стрелки вращают, плюс и минус меняют масштаб.|Стрілки обертають, плюс і мінус змінюють масштаб.",
              )
            }
          />
          <div className="viewTools">
            <LiquidKey
              title={spinHint}
              aria-label={spinHint}
              aria-pressed={spin}
              onClick={() => play(!spin)}
            >
              {spin ? <Pause /> : <Play />}
            </LiquidKey>
            <LiquidKey
              title={top}
              aria-label={top}
              onClick={() => {
                play(false);
                plot.current?.reset(true);
              }}
            >
              <Scan />
            </LiquidKey>
            <LiquidKey
              title={home}
              aria-label={home}
              onClick={() => {
                play(false);
                plot.current?.reset();
              }}
            >
              <RotateCcw />
            </LiquidKey>
            <LiquidKey
              aria-label={t("Приблизить|Наблизити")}
              onClick={() => plot.current?.magnify(1.2)}
            >
              <Plus />
            </LiquidKey>
            <LiquidKey
              aria-label={t("Отдалить|Віддалити")}
              onClick={() => plot.current?.magnify(1 / 1.2)}
            >
              <Minus />
            </LiquidKey>
          </div>
        </div>
        <div className="quadHint">
          <Move />
          {tip}
        </div>
        <div
          className="quadTypes"
          role="group"
          aria-label={t("Вид поверхности|Вид поверхні")}
        >
          {kinds.map((k) => (
            <LiquidKey
              key={k}
              aria-label={t(shapes[k])}
              title={t(shapes[k])}
              aria-pressed={m.kind === k}
              onClick={() => set({ ...m, kind: k })}
            >
              <svg
                viewBox="0 0 32 32"
                aria-hidden
                stroke="currentColor"
                fill="none"
                strokeWidth="1.6"
              >
                <path d={icons[k]} />
              </svg>
            </LiquidKey>
          ))}
        </div>
      </div>
      <div className="quadControls">
        <div className="quadControlHead">
          <strong>{t("Уравнение|Рівняння")}</strong>
          <LiquidKey onClick={() => restore(start)}>
            <RotateCcw />
            {t("Сбросить|Скинути")}
          </LiquidKey>
        </div>
        <div
          className="quadFormula"
          dangerouslySetInnerHTML={{
            __html: katex.renderToString(equation(m), { displayMode: true }),
          }}
        />
        <div className="quadParameters">
          {slider("a")}
          {slider("b")}
          {m.kind !== "cylinder" && slider("c")}
        </div>
        <div className="quadCross">
          <button
            className="quadToggle"
            role="switch"
            aria-checked={cut}
            onClick={() => show(!cut)}
          >
            <Layers />
            {t("Сечение|Переріз")} z = h<i />
          </button>
          {cut && (
            <>
              {slider("h")}
              <Section m={m} />
              <p className="quadObservation">{t(observations[m.kind])}</p>
            </>
          )}
        </div>
        <div className="quadExamples">
          <span>{t("Из урока|З уроку")}</span>
          {examples.map((preset, i) => (
            <LiquidKey
              key={i}
              aria-pressed={m === preset}
              title={t("Пример |Приклад ") + (i + 1)}
              onClick={() => restore(preset)}
            >
              0{i + 1}
            </LiquidKey>
          ))}
        </div>
      </div>
    </div>
  );
}
