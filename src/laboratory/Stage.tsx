import {
  useRef,
  useLayoutEffect,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import {
  Minus,
  Plus,
  RotateCcw,
  Expand,
  Shrink,
  Grid3X3,
  Axis3D,
  Orbit,
  Hand,
  MousePointer2,
  Play,
  Pause,
  StepForward,
} from "lucide-react";
import { useText, useApp } from "../app/model";
import { pixelCap, usePrefs, useQuietMotion } from "../app/preferences";
import { clamp, fmt } from "./expression";
import {
  initialView,
  type Geometry,
  type Experiment,
  type Curves,
} from "./experiments";
import { draw2, draw3, plane } from "./draw";

export type Props = {
  s: Experiment;
  g: Geometry;
  f: Curves;
  update: (patch: Partial<Experiment>) => void;
};
export function Tool({
  title,
  children,
  action,
  active,
  cls = "",
}: {
  title: string;
  children: ReactNode;
  action: () => void;
  active?: boolean;
  cls?: string;
}) {
  const t = useText();
  return (
    <button
      type="button"
      className={"instrument " + cls}
      title={t(title)}
      aria-label={t(title)}
      aria-pressed={active}
      onClick={action}
    >
      {children}
    </button>
  );
}
export function Slider({
  label,
  value,
  min,
  max,
  step = 0.1,
  set,
  caption,
  precision = 3,
  readonly = false,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  set: (x: number) => void;
  caption?: string;
  precision?: number;
  readonly?: boolean;
}) {
  const [draft, write] = useState<string | null>(null);
  const t = useText();
  function commit() {
    if (
      draft !== null &&
      draft.trim() &&
      isFinite(Number(draft.replace(",", ".")))
    )
      set(clamp(Number(draft.replace(",", ".")), min, max));
    write(null);
  }
  return (
    <div className="benchSlider">
      <span>{t(label)}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={t(label)}
        onChange={(e) => set(+e.target.value)}
        style={{
          backgroundSize:
            clamp(((value - min) * 100) / (max - min), 0, 100) + "% 100%",
        }}
      />
      {readonly ? (
        <output>{caption ?? fmt(value, precision)}</output>
      ) : (
        <input
          className="scalar"
          inputMode="decimal"
          aria-label={t(label)}
          value={draft ?? fmt(value, precision)}
          onChange={(e) => write(e.target.value)}
          onFocus={(e) => e.target.select()}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") write(null);
          }}
        />
      )}
    </div>
  );
}
function play(s: Experiment) {
  return s.tab === 0
    ? "Поворот и перенос|Поворот і перенесення"
    : s.tab === 2
      ? "Преобразование|Перетворення"
      : s.tab === 3
        ? "Разбиение|Розбиття"
        : "Точка касания|Точка дотику";
}
function Timeline({ s, update }: Props) {
  const t = useText(),
    quiet = useQuietMotion(),
    panel = useApp((a) => a.panel);
  const [playing, setPlaying] = useState(false);
  const start = useRef({ time: 0, from: 0 });
  const isArea = s.tab === 3,
    isFn = s.tab === 1;
  const value = isArea ? s.n : isFn ? s.x : s.phase;
  const min = isArea ? 1 : isFn ? -5 : 0,
    max = isArea ? 1000 : isFn ? 5 : 1;
  const change = (x: number) =>
    update(
      isArea
        ? { n: Math.round(x) }
        : isFn
          ? { x: +x.toFixed(3) }
          : { phase: x },
    );
  useEffect(() => {
    if (!playing || quiet || panel) {
      setPlaying(false);
      return;
    }
    let id = 0;
    const tick = (now: number) => {
      const u = clamp(
        (now - start.current.time) / (isArea ? 5400 : isFn ? 5100 : 2500),
        0,
        1,
      );
      const v = isArea ? u * u * u : u * u * (3 - 2 * u);
      change(start.current.from + (max - start.current.from) * v);
      if (u < 1) id = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, quiet, panel]);
  const begin = () => {
    if (quiet) {
      change(value >= max ? min : max);
      return;
    }
    start.current = {
      time: performance.now(),
      from: value >= max ? min : value,
    };
    setPlaying(!playing);
  };
  return (
    <div className="timeLine">
      <Tool title={playing ? "Пауза" : play(s)} cls="goTime" action={begin}>
        {quiet ? <StepForward /> : playing ? <Pause /> : <Play />}
      </Tool>
      <Slider
        label={play(s)}
        min={min}
        max={max}
        step={isArea ? 1 : 0.01}
        value={clamp(value, min, max)}
        readonly
        caption={
          isArea
            ? "n = " + s.n
            : isFn
              ? "x = " + fmt(s.x, 2)
              : Math.round(s.phase * 100) + "%"
        }
        set={(v) => {
          setPlaying(false);
          change(v);
        }}
      />
    </div>
  );
}
export function Stage({
  s,
  g,
  f,
  update,
  heading,
  result,
  children,
}: Props & { heading: string; result: ReactNode; children?: ReactNode }) {
  const t = useText(),
    canvas = useRef<HTMLCanvasElement>(null);
  const { quality, night } = usePrefs();
  const [large, expand] = useState(false);
  const [rect, resize] = useState({ w: 0, h: 0 });
  const space =
    s.tab === 0 || s.tab === 4 || (s.tab === 2 && g.matrix.length === 3);
  const camera = s.view;
  const view = (next: Partial<typeof camera>) =>
    update({ view: { ...camera, ...next } });
  const zoom = (factor: number) =>
    view({ zoom: clamp(camera.zoom * factor, 0.25, 6) });
  const touch = useRef(new Map<number, { x: number; y: number }>());
  const pointer = useRef({ x: 0, y: 0, mode: "", dist: 0 });
  const controls = useRef({ zoom });
  controls.current = { zoom };
  useLayoutEffect(() => {
    const el = canvas.current!;
    const observer = new ResizeObserver(() =>
      resize({ w: el.clientWidth, h: el.clientHeight }),
    );
    observer.observe(el);
    function wheel(e: WheelEvent) {
      if (Math.abs(e.deltaY) > 0) {
        e.preventDefault();
        controls.current.zoom(Math.exp(-clamp(e.deltaY * 0.0012, -0.35, 0.35)));
      }
    }
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      observer.disconnect();
      el.removeEventListener("wheel", wheel);
    };
  }, []);
  useEffect(() => {
    const close = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") expand(false);
    };
    if (large) window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [large]);
  useLayoutEffect(() => {
    const { w, h } = rect,
      el = canvas.current;
    if (!w || !h || !el) return;
    const scale = Math.min(devicePixelRatio, pixelCap[quality]);
    if (
      el.width !== Math.round(w * scale) ||
      el.height !== Math.round(h * scale)
    ) {
      el.width = Math.round(w * scale);
      el.height = Math.round(h * scale);
    }
    const c = el.getContext("2d")!;
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.clearRect(0, 0, w, h);
    if (space) draw3(c, w, h, s, g, night);
    else draw2(c, w, h, s, g, f, night);
  }, [s, g, f, space, quality, night, rect]);
  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };
  function down(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = pos(e);
    touch.current.set(e.pointerId, { x, y });
    const p = plane(rect.w, rect.h, s, g, f.fn.f);
    const p0 = p.point(s.x, f.t[0]);
    const mode = space
      ? "orbit"
      : s.tab === 1 && Math.hypot(x - p0[0], y - p0[1]) < 30
        ? "x"
        : s.tab === 3 && Math.abs(x - p.point(s.a, 0)[0]) < 18
          ? "a"
          : s.tab === 3 && Math.abs(x - p.point(s.b, 0)[0]) < 18
            ? "b"
            : "move";
    pointer.current = { x, y, mode, dist: 0 };
  }
  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!touch.current.has(e.pointerId)) return;
    const { x, y } = pos(e);
    touch.current.set(e.pointerId, { x, y });
    const p = pointer.current;
    if (touch.current.size > 1) {
      const [a, b] = Array.from(touch.current.values());
      const length = Math.hypot(a.x - b.x, a.y - b.y);
      if (p.dist > 1 && length > 1) zoom(length / p.dist);
      p.dist = length;
      return;
    }
    const dx = x - p.x,
      dy = y - p.y;
    p.x = x;
    p.y = y;
    if (p.mode === "orbit")
      view({
        yaw: camera.yaw - dx * 0.009,
        pitch: clamp(camera.pitch + dy * 0.008, -1.5, 1.5),
      });
    else if (p.mode === "move")
      view({ dx: camera.dx + dx, dy: camera.dy + dy });
    else {
      const u = plane(rect.w, rect.h, s, g, f.fn.f).x(x);
      update({
        [p.mode]: +clamp(
          u,
          p.mode === "x" ? -5 : -20,
          p.mode === "x" ? 5 : 20,
        ).toFixed(2),
      });
    }
  }
  function release(e: React.PointerEvent) {
    touch.current.delete(e.pointerId);
    const other = touch.current.values().next().value;
    if (other)
      pointer.current = { ...other, mode: space ? "orbit" : "move", dist: 0 };
  }
  return (
    <div className={"benchStage" + (large ? " isExpanded" : "")}>
      <div className="stageMain">
        <div className="stageTitle">
          <div>
            <h2>{t(heading)}</h2>
            {result}
          </div>
          <div className="stageTools">
            <Tool
              title="Сетка|Сітка"
              active={camera.grid}
              action={() => view({ grid: !camera.grid })}
            >
              <Grid3X3 />
            </Tool>
            <Tool
              title="Оси|Осі"
              active={camera.axes}
              action={() => view({ axes: !camera.axes })}
            >
              <Axis3D />
            </Tool>
            <Tool
              title={
                large ? "Свернуть|Згорнути" : "На весь экран|На весь екран"
              }
              action={() => expand(!large)}
            >
              {large ? <Shrink /> : <Expand />}
            </Tool>
          </div>
        </div>
        <div className="benchDrawing" data-space={space}>
          <canvas
            ref={canvas}
            aria-label={t(heading)}
            tabIndex={0}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={release}
            onPointerCancel={release}
            onLostPointerCapture={release}
            onDoubleClick={() => view(initialView)}
            onKeyDown={(e) => {
              const a =
                  e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0,
                b = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0;
              if (a || b) {
                e.preventDefault();
                if (space)
                  view({
                    yaw: camera.yaw + a * 0.12,
                    pitch: clamp(camera.pitch + b * 0.12, -1.5, 1.5),
                  });
                else view({ dx: camera.dx + a * 20, dy: camera.dy - b * 20 });
              }
              if (e.key === "+" || e.key === "=") zoom(1.2);
              if (e.key === "-") zoom(1 / 1.2);
              if (e.key === "Home") view(initialView);
            }}
          />
        </div>
        <div className="zoomBar">
          <Tool title="Приблизить|Наблизити" action={() => zoom(1.25)}>
            <Plus />
          </Tool>
          <span>{Math.round(camera.zoom * 100)}%</span>
          <Tool title="Отдалить|Віддалити" action={() => zoom(0.8)}>
            <Minus />
          </Tool>
          <Tool
            title="Сбросить вид|Скинути вигляд"
            action={() => view(initialView)}
          >
            <RotateCcw />
          </Tool>
        </div>
        <div className="benchTip">
          {space ? <Orbit /> : s.tab === 1 ? <MousePointer2 /> : <Hand />}
          {t(
            space
              ? "Тяни для вращения|Тягни для обертання"
              : s.tab === 1
                ? "Перетащи точку на графике|Перетягни точку на графіку"
                : "Тяни для перемещения|Тягни для переміщення",
          )}
        </div>
        {children}
      </div>
      {s.tab !== 4 && <Timeline s={s} g={g} f={f} update={update} />}
    </div>
  );
}
