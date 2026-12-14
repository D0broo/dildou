import { memo, useLayoutEffect, useMemo, useRef, useState } from "react";
import katex from "katex";
import {
  Minus,
  Plus,
  Scan,
  Play,
  Pause,
  RotateCcw,
  Move,
  Orbit,
} from "lucide-react";
import { useText } from "../../app/model";
import { LiquidKey } from "../../app/LiquidKey";
import { LabHeader } from "./LabHeader";
import { labs } from "./index";
import { Plot, clamp, home, type Field, type Camera, valueOf } from "./plot";
import "../surfaces/surfaces.css";
import "./labs.css";

const MathLine = memo(function MathLine({ formula }: { formula: string }) {
  return (
    <div
      className="labMath"
      dangerouslySetInnerHTML={{
        __html: katex.renderToString(formula, { displayMode: true }),
      }}
    />
  );
});
function Slider({
  field,
  value,
  set,
  index,
}: {
  field: Field;
  value: number;
  set: (x: number) => void;
  index: number;
}) {
  const t = useText(),
    [draft, edit] = useState<string | null>(null);
  const [symbol, title, min, max, step] = field,
    label = t(title) + " " + symbol;
  return (
    <div className="quadSlider labSlider" data-variable={"abch"[index % 4]}>
      <label htmlFor={"lab-" + index}>{symbol}</label>
      <div>
        <span>{t(title)}</span>
        <input
          type="range"
          id={"lab-" + index}
          aria-label={label}
          value={value}
          min={min}
          max={max}
          step={step}
          style={{
            backgroundSize: (100 * (value - min)) / (max - min) + "% 100%",
          }}
          onChange={(e) => set(e.currentTarget.valueAsNumber)}
        />
      </div>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={draft ?? value}
        aria-label={t("Значение |Значення ") + symbol}
        onFocus={(e) => e.currentTarget.select()}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        onChange={(e) => {
          const number = e.currentTarget.valueAsNumber;
          edit(e.currentTarget.value);
          if (Number.isFinite(number) && number === valueOf(field, number))
            set(number);
        }}
        onBlur={(e) => {
          if (Number.isFinite(e.currentTarget.valueAsNumber))
            set(valueOf(field, e.currentTarget.valueAsNumber));
          edit(null);
        }}
      />
    </div>
  );
}

const modes: Record<string, string[]> = {
  conics: ["Эллипс|Еліпс", "Гипербола|Гіпербола", "Парабола"],
  numbers: ["Деление|Ділення", "Умножение|Множення"],
  methods: ["По частям|Частинами", "Замена|Заміна"],
};
const animated: Record<string, number> = {
  bounded: 2,
  fourier: 2,
  resolvent: 2,
  measurable: 3,
  sets: 2,
  functions: 2,
  sides: 2,
  standard: 1,
  derivative: 1,
  differential: 1,
  hospital: 1,
  graph: 2,
  rational: 1,
  trig: 1,
  radicals: 1,
  methods: 1,
  dot: 2,
};
function initial(fields: Field[]) {
  return fields.map((f) => f[5]);
}
export default function LessonLab({ id }: { id: string }) {
  const t = useText(),
    lab = labs[id],
    { fields, space, camera = home } = lab;
  const [values, update] = useState(() => initial(fields));
  const [view, look] = useState(camera);
  const [running, play] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  const plot = useRef<Plot | null>(null);
  const grip = useRef<{
    id: number;
    x: number;
    y: number;
    view: Camera;
    plot: Plot;
    drag: typeof scene.drag;
    values: number[];
  } | null>(null);
  const scene = useMemo(() => lab.build(values), [lab, values]);
  const driver = animated[id] ?? 0;
  const mode = modes[id];
  function change(index: number, x: number) {
    play(false);
    update((prev) =>
      prev.map((v, i) => (index === i ? valueOf(fields[i], x) : v)),
    );
  }
  function zoom(factor: number) {
    look((c) => ({ ...c, zoom: clamp(c.zoom * factor, 0.5, 4) }));
  }
  function resetView() {
    play(false);
    look(camera);
  }
  function restore(v: number[]) {
    resetView();
    update(v);
  }
  const drawRef = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d")!;
    drawRef.current = () => {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (
        canvas.width !== Math.round(w * dpr) ||
        canvas.height !== Math.round(h * dpr)
      ) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const g = new Plot(ctx, w, h, view, t, scene);
      scene.draw(g);
      g.finish();
      plot.current = g;
    };
    drawRef.current();
  }, [scene, view, t]);
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const observer = new ResizeObserver(() => drawRef.current());
    observer.observe(canvas);
    function wheel(e: WheelEvent) {
      e.preventDefault();
      zoom(Math.exp(-Math.sign(e.deltaY) * 0.11));
    }
    canvas.addEventListener("wheel", wheel, { passive: false });
    return () => {
      observer.disconnect();
      canvas.removeEventListener("wheel", wheel);
    };
  }, []);
  useLayoutEffect(() => {
    if (!running) return;
    const field = fields[driver],
      [, , min, max] = field;
    let phase = (values[driver] - min) / (max - min),
      last = performance.now(),
      raf: number;
    const step = (now: number) => {
      const dt = Math.min(65, now - last);
      if (dt >= (space ? 16 : 40) && !document.hidden) {
        last = now;
        if (space) look((c) => ({ ...c, yaw: c.yaw + dt * 0.00042 }));
        else {
          phase = (phase + dt / 6800) % 2;
          const x = valueOf(
            field,
            min + (1 - Math.abs(phase - 1)) * (max - min),
          );
          update((prev) =>
            prev[driver] === x
              ? prev
              : prev.map((v, i) => (i === driver ? x : v)),
          );
        }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [running, driver, fields, space]);
  const tip = space
    ? t("Тяни для вращения|Тягни для обертання")
    : scene.drag
      ? t("Перетащи точку на графике|Перетягни точку на графіку")
      : t("Тяни вдоль оси x|Тягни вздовж осі x");
  const playLabel = running
    ? t("Пауза")
    : space
      ? t("Автовращение|Автообертання")
      : t("Анимировать |Анімувати ") + fields[driver][0];
  const buttons = [
    {
      label: playLabel,
      Icon: running ? Pause : Play,
      act: () => play(!running),
      pressed: running,
    },
    { label: t("Уменьшить|Зменшити"), Icon: Minus, act: () => zoom(1 / 1.2) },
    { label: t("Увеличить|Збільшити"), Icon: Plus, act: () => zoom(1.2) },
    {
      label: t("Вернуть исходный вид|Повернути початковий вигляд"),
      Icon: Scan,
      act: resetView,
    },
  ];
  return (
    <div className="quadLab lessonLab">
      <LabHeader space={!!space} />
      <div className="quadStage labStage">
        <div className="labLegend">
          {scene.legend.map(([color, text], i) => (
            <span key={i}>
              <i style={{ background: color }} />
              {t(text)}
            </span>
          ))}
        </div>
        <div className="quadPlot">
          <canvas
            className="quadCanvas"
            ref={ref}
            tabIndex={0}
            aria-label={tip}
            aria-describedby="lab-note"
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0 || !plot.current) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              play(false);
              grip.current = {
                id: e.pointerId,
                x: e.clientX,
                y: e.clientY,
                plot: plot.current,
                drag: scene.drag,
                view,
                values,
              };
            }}
            onLostPointerCapture={() => {
              grip.current = null;
            }}
            onPointerMove={(e) => {
              const start = grip.current;
              if (!start || e.pointerId !== start.id) return;
              const dx = e.clientX - start.x,
                dy = e.clientY - start.y;
              if (space)
                look({
                  ...start.view,
                  yaw: start.view.yaw + dx * 0.009,
                  pitch: clamp(start.view.pitch + dy * 0.009, -1.52, 1.52),
                });
              else if (start.drag) {
                const r = e.currentTarget.getBoundingClientRect();
                const v = start.drag(
                  ...start.plot.world(e.clientX - r.left, e.clientY - r.top),
                  start.plot.world(start.x - r.left, start.y - r.top),
                );
                update(v.map((x, i) => valueOf(fields[i], x)));
              } else
                change(
                  driver,
                  start.values[driver] +
                    (dx / start.plot.w) *
                      (fields[driver][3] - fields[driver][2]),
                );
            }}
            onKeyDown={(e) => {
              const x =
                  Number(e.key === "ArrowRight") -
                  Number(e.key === "ArrowLeft"),
                y = Number(e.key === "ArrowUp") - Number(e.key === "ArrowDown");
              if (x || y) {
                e.preventDefault();
                play(false);
                if (space)
                  look((c) => ({
                    ...c,
                    yaw: c.yaw + x * 0.12,
                    pitch: clamp(c.pitch + y * 0.12, -1.52, 1.52),
                  }));
                else
                  change(driver, values[driver] + (x + y) * fields[driver][4]);
              }
              if (e.key === "Home") resetView();
              if (e.key === "+") zoom(1.2);
              if (e.key === "-") zoom(1 / 1.2);
            }}
          />
        </div>
        <div className="labFooter">
          <span className="quadHint">
            {space ? <Orbit /> : <Move />}
            {tip}
          </span>
          {buttons.map(({ label, Icon, act, pressed }, i) => (
            <LiquidKey
              key={i}
              title={label}
              aria-label={label}
              aria-pressed={pressed}
              onClick={act}
            >
              <Icon />
            </LiquidKey>
          ))}
        </div>
      </div>
      <div className="quadControls">
        <div className="quadControlHead">
          <strong>{t("Параметры|Параметри")}</strong>
          <LiquidKey onClick={() => restore(initial(fields))}>
            <RotateCcw />
            {t("Сбросить|Скинути")}
          </LiquidKey>
        </div>
        {mode && (
          <div className="labPresets">
            {mode.map((v, i) => (
              <LiquidKey
                key={i}
                aria-pressed={values.at(-1) === i + 1}
                onClick={() => change(fields.length - 1, i + 1)}
              >
                {t(v)}
              </LiquidKey>
            ))}
          </div>
        )}
        <div className="quadFormula">
          {scene.formula.map((s, i) => (
            <MathLine key={i} formula={s} />
          ))}
        </div>
        <div>
          {fields.map((field, i) =>
            mode && i === fields.length - 1 ? null : (
              <Slider
                field={field}
                index={i}
                value={values[i]}
                key={i}
                set={(v) => change(i, v)}
              />
            ),
          )}
        </div>
        <div className="labResult" aria-live={running ? "off" : "polite"}>
          <span>{t(scene.label)}</span>
          <MathLine formula={scene.result} />
        </div>
        <p className="quadObservation" id="lab-note">
          {t(scene.note)}
        </p>
        {id !== "conics" && id !== "methods" && (
          <div className="labPresets">
            {lab.presets.map(([name, ...v], i) => (
              <LiquidKey
                key={i}
                onClick={() => restore(v)}
                aria-pressed={v.every((x, j) => x === values[j])}
              >
                {t(name)}
              </LiquidKey>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
