import { usePrefs, pixelCap, useQuietMotion } from "../app/preferences";
import { useMedia } from "../app/useMedia";
import { MaterialsButton } from "../sources/MaterialsButton";
import { LiquidKey } from "../app/LiquidKey";
import { KeyIcon } from "../app/KeyIcon";
import { warmNeurons } from "./lessonNeuron";
import { diveIn } from "./Dive";
import { chapterFlight } from "../lesson/ChapterFlight";
import { MapNeuron, type WaveListeners } from "./MapNeuron";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  lazy,
  Suspense,
} from "react";
import { ArrowUpRight, AudioWaveform, ZoomOut } from "lucide-react";
import gsap from "gsap";
import { go, useApp, useText, openMap } from "../app/model";
import { network, pulseLayer, type Point } from "./paint";
import "./graph.css";
const importReader = () =>
  import("../lesson/Lesson").then((m) => ({ default: m.Reader }));
let preload: ReturnType<typeof importReader> | undefined;
const loadReader = () => (preload ??= importReader());
const Reader = lazy(loadReader);
function MapView({
  paused,
  selected,
  open,
}: {
  paused: boolean;
  selected: number;
  open: (path: string, box: DOMRect) => void;
}) {
  const { topic, url, lesson, panel } = useApp(),
    t = useText();
  const quality = usePrefs((s) => s.quality);
  const lessons = topic!.lessons;
  const box = useRef<HTMLDivElement>(null);
  const vertical = useMedia("(max-width: 960px)") || lessons.length > 7;
  const waves = useMemo<WaveListeners>(() => new Map(), []);
  const pauseMotion = useRef<((stop: boolean) => void) | null>(null);
  const [hover, setHover] = useState(-1);
  const active = lesson ? selected : hover < 0 ? selected : hover;
  useEffect(() => {
    if (lesson || panel) return;
    // Skip cells the pointer just crosses on the way to its destination.
    let cancel: (() => void) | undefined;
    const timer = window.setTimeout(() => {
      cancel = warmNeurons([active]);
    }, 100);
    return () => {
      clearTimeout(timer);
      cancel?.();
    };
  }, [active, lesson, quality, panel]);
  useLayoutEffect(() => {
    const el = box.current!;
    const [bg, fx] = Array.from(
      el.querySelectorAll(":scope > canvas") as NodeListOf<HTMLCanvasElement>,
    ).map((c) => c.getContext("2d")!);
    let nodes: Point[] = [];
    const { pulse, clear } = pulseLayer(fx);
    let stopped = true,
      lastNode = -1;
    const clock = { time: 0 };
    const steps = 2 * (lessons.length - 1);
    function update() {
      if (stopped) return;
      const signal = pulse(nodes, clock.time, vertical);
      if (!signal) return;
      if (lastNode !== signal.node) waves.get(lastNode)?.(0);
      lastNode = signal.node;
      waves.get(lastNode)?.(signal.progress);
    }
    function draw() {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      const ratio = Math.min(window.devicePixelRatio, pixelCap[quality]);
      for (const ctx of [bg, fx]) {
        ctx.canvas.width = w * ratio;
        ctx.canvas.height = h * ratio;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      }
      nodes = Array.from(el.querySelectorAll<HTMLElement>(".cell")).map(
        (n) => ({ x: n.offsetLeft, y: n.offsetTop }),
      );
      network(bg, nodes, w, h, vertical);
      update();
    }
    const obs = new ResizeObserver(draw);
    obs.observe(el);
    const motion =
      lessons.length < 2
        ? null
        : gsap.fromTo(
            clock,
            { time: 0 },
            {
              paused: true,
              time: steps,
              ease: "none",
              repeat: -1,
              duration: 1.6 * steps,
              onUpdate: update,
            },
          );
    pauseMotion.current = (stop) => {
      stopped = stop;
      if (stop) {
        motion?.pause();
        clear();
        waves.get(lastNode)?.(0);
        lastNode = -1;
      } else motion?.play();
    };
    return () => {
      pauseMotion.current = null;
      obs.disconnect();
      motion?.kill();
      clear();
      waves.get(lastNode)?.(0);
    };
  }, [vertical, lessons, waves, quality]);
  useLayoutEffect(() => {
    const sync = () => pauseMotion.current?.(paused || document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [vertical, lessons, waves, quality, paused]);
  useLayoutEffect(() => {
    if (paused || vertical || matchMedia("(hover:none)").matches) return;
    const el = box.current!;
    // The plane stays fixed even while its child tilts towards the pointer.
    let area: DOMRect | undefined;
    let frame = 0,
      x = 0,
      y = 0,
      last = 0;
    function invalidate() {
      area = undefined;
    }
    function applyTilt(now: number) {
      if (now - last < 40) {
        frame = requestAnimationFrame(applyTilt);
        return;
      }
      last = now;
      frame = 0;
      const rect = (area ??= el.parentElement!.getBoundingClientRect());
      if (!rect.width || !rect.height) return;
      const yaw = ((x - rect.left) / rect.width - 0.5) * 4;
      const pitch = (0.5 - (y - rect.top) / rect.height) * 4;
      el.style.transform =
        "rotateX(" +
        pitch.toFixed(2) +
        "deg) rotateY(" +
        yaw.toFixed(2) +
        "deg)";
    }
    function move(e: PointerEvent) {
      x = e.clientX;
      y = e.clientY;
      if (!frame) frame = requestAnimationFrame(applyTilt);
    }
    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      invalidate();
      el.style.removeProperty("transform");
    }
    const resize = new ResizeObserver(invalidate);
    resize.observe(el.parentElement!);
    window.addEventListener("scroll", invalidate, true);
    window.addEventListener("resize", invalidate);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", reset);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", reset);
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", invalidate, true);
      window.removeEventListener("resize", invalidate);
      el.style.removeProperty("transform");
    };
  }, [paused, vertical, lessons, quality]);
  return (
    <div
      className={"field " + (vertical ? "vertical" : "")}
      ref={box}
      style={vertical ? { height: lessons.length * 144 + 42 } : undefined}
    >
      <canvas aria-hidden />
      <canvas className="signal" aria-hidden />
      {lessons.map((l, i) => {
        const path = url + "/" + l.id;
        const start =
          lessons.length === 1
            ? 50
            : 50 +
              (i - (lessons.length - 1) / 2) *
                Math.min(32, 80 / (lessons.length - 1));
        return (
          <a
            key={l.id}
            className="cell"
            data-active={active === i}
            href={path}
            style={
              vertical
                ? { top: 90 + i * 144, left: i % 2 ? "23%" : "18%" }
                : {
                    left: start + "%",
                    top: [55, 39, 58, 42, 57, 39][i % 6] + "%",
                  }
            }
            onPointerEnter={() => {
              setHover(i);
              void loadReader();
            }}
            onPointerLeave={() => setHover(-1)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(-1)}
            onClick={(e) => {
              if (!e.ctrlKey && !e.metaKey && !e.shiftKey) {
                e.preventDefault();
                setHover(-1);
                open(
                  path,
                  e.currentTarget
                    .querySelector(".arbor")!
                    .getBoundingClientRect(),
                );
              }
            }}
          >
            <MapNeuron index={i} waves={waves} />
            <span className="caption">
              <small>
                {String(i + 1).padStart(2, "0")}　/　
                {t(
                  url.startsWith("/functional/")
                    ? "Глава|Розділ"
                    : "Лекция|Лекція",
                )}{" "}
                {l.lecture.split(" ")[0]}
              </small>
              <strong>{t(l.title)}</strong>
            </span>
          </a>
        );
      })}
    </div>
  );
}
export function Graph() {
  const { topic, url, lesson, panel } = useApp(),
    t = useText();
  const [list, setList] = useState(false),
    [paused, setPaused] = useState(false);
  const [last, setLast] = useState(0);
  const [visitedMap, setVisitedMap] = useState(!lesson);
  useEffect(() => {
    if (!lesson) {
      setVisitedMap(true);
      const id = window.setTimeout(() => {
        void loadReader();
      }, 350);
      return () => clearTimeout(id);
    }
  }, [lesson]);
  const opened = useRef(false);
  const launch = useRef<DOMRect | null>(null);
  const gust = useRef<{
    target: string;
    direction: -1 | 1;
    stop: () => void;
  } | null>(null);
  const turn = (path: string) => {
    if (path === location.pathname) return;
    gust.current?.stop();
    gust.current = null;
    if (simple || path === url) {
      go(path);
      return;
    }
    const dest = topic!.lessons.findIndex(
      (item) => url + "/" + item.id === path,
    );
    const direction = dest > selected ? 1 : -1;
    gust.current = {
      target: path,
      direction,
      stop: chapterFlight(
        sheet.current!,
        direction,
        () => go(path),
        () => {
          gust.current = null;
        },
      ),
    };
  };
  useLayoutEffect(
    () => () => {
      gust.current?.stop();
      gust.current = null;
    },
    [],
  );

  const simple = useQuietMotion();
  const selected = lesson ? topic!.lessons.indexOf(lesson) : last;
  useEffect(() => {
    if (!lesson || panel) return;
    const neighbors = [selected + 1, selected - 1].filter(
      (i) => i >= 0 && i < topic!.lessons.length,
    );
    return warmNeurons(neighbors);
  }, [lesson, panel, selected, topic]);
  const sky = useRef<HTMLDivElement>(null),
    sheet = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (simple && gust.current) {
      const { target, stop } = gust.current;
      gust.current = null;
      stop();
      if (target !== location.pathname) go(target);
    } else if (gust.current && gust.current.target !== location.pathname) {
      gust.current.stop();
      gust.current = null;
    }
    const focus = launch.current;
    launch.current = null;
    if (lesson) {
      setLast(selected);
      opened.current = true;
      sheet.current?.focus({ preventScroll: true });
    } else if (opened.current) {
      const node = sky.current?.querySelectorAll<HTMLElement>(
        ".cell,.mapList button",
      )[last];
      node?.focus({ preventScroll: true });
      node?.scrollIntoView({ block: "nearest", behavior: "instant" });
      opened.current = false;
    }
    if (simple) return;
    if (lesson && focus)
      return diveIn(focus, selected, sky.current!, sheet.current!);
    const ctx = gsap.context(() => {
      if (lesson) {
        gsap.fromTo(
          sheet.current,
          { opacity: 0, x: gust.current ? -48 * gust.current.direction : 0 },
          {
            x: 0,
            opacity: 1,
            duration: gust.current ? 0.54 : 0.26,
            ease: "power3.out",
            clearProps: "opacity,transform",
          },
        );
      } else {
        gsap.fromTo(
          sky.current,
          { scale: 1.06, opacity: 0.6 },
          {
            scale: 1,
            opacity: 1,
            duration: 0.55,
            ease: "power3.out",
            clearProps: "all",
          },
        );
      }
    });
    return () => ctx.revert();
  }, [lesson, simple]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (!e.defaultPrevented && e.key === "Escape" && !panel && lesson)
        go(url);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [panel, lesson, url]);
  return (
    <div className={"graph " + (lesson ? "reading" : "")}>
      <div
        className="sky"
        ref={sky}
        inert={!!lesson}
        data-stop={paused || simple || !!lesson || !!panel}
      >
        <div className="graphTop wrap">
          <div>
            <small>
              <AudioWaveform />
              {t("Карта уроков|Карта уроків")}
              <button
                className="allTopics"
                onClick={openMap}
                title={t("Отдалить до карты знаний|Віддалити до карти знань")}
              >
                <ZoomOut />
                {t("Все темы|Усі теми")}
              </button>
            </small>
            <h1 data-long={t(topic!.title).length > 22}>
              {t(topic!.title)}
              <span>.</span>
            </h1>
          </div>
          <div className="controls">
            <MaterialsButton />
            {!simple && !list && (
              <LiquidKey
                className="hold"
                aria-pressed={paused}
                aria-label={
                  paused
                    ? t("Запустить импульсы|Запустити імпульси")
                    : t("Остановить импульсы|Зупинити імпульси")
                }
                onClick={() => setPaused(!paused)}
              >
                {paused ? <KeyIcon name="play" /> : <KeyIcon name="pause" />}
              </LiquidKey>
            )}
            <div className="switch">
              <LiquidKey aria-pressed={!list} onClick={() => setList(false)}>
                <KeyIcon name="path" />
                {t("Граф")}
              </LiquidKey>
              <LiquidKey aria-pressed={list} onClick={() => setList(true)}>
                <KeyIcon name="list" />
                {t("Список")}
              </LiquidKey>
            </div>
          </div>
        </div>
        <div
          className="mapScroll"
          key={list ? "list" : "graph"}
          role="region"
          aria-label={t("Карта уроков|Карта уроків")}
          tabIndex={0}
        >
          {!visitedMap && lesson ? null : list ? (
            <div className="mapList wrap">
              {topic!.lessons.map((l, i) => (
                <button key={l.id} onClick={() => go(url + "/" + l.id)}>
                  <small>0{i + 1}</small>
                  {t(l.title)}
                  <ArrowUpRight />
                </button>
              ))}
            </div>
          ) : (
            <div className="mapPlane">
              <MapView
                selected={selected}
                open={(path, box) => {
                  launch.current = box;
                  go(path);
                }}
                paused={paused || simple || !!lesson || !!panel}
              />
            </div>
          )}
        </div>
      </div>
      {lesson && (
        <div className="sheet" ref={sheet} tabIndex={-1}>
          <div className="paper">
            <Suspense fallback={<div className="wrap py-12">…</div>}>
              <Reader key={lesson.id} turn={turn} />
            </Suspense>
          </div>
        </div>
      )}
    </div>
  );
}
