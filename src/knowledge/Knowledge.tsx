import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  memo,
  type CSSProperties,
} from "react";
import {
  ArrowRight,
  ChevronRight,
  Minus,
  Plus,
  Scan,
  Network,
  Move,
  X,
  Orbit,
} from "lucide-react";
import { LiquidKey } from "../app/LiquidKey";
import { topics, useText, useApp, go, leaveMap } from "../app/model";
import { usePrefs, quietMotion } from "../app/preferences";
import { viewReady } from "../app/ready";
import { mapCell } from "../graph/voxels";
import { nodes, pathTo, byId, link, type Vertex, type XY } from "./paths";
import { makeCamera } from "./camera";
import "./knowledge.css";
const lessons = nodes.reduce((n, v) => n + topics[v.url].lessons.length, 0);
const Neuropil = memo(function Neuropil({ i }: { i: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const night = usePrefs((s) => s.night),
    quality = usePrefs((s) => s.quality);
  useLayoutEffect(() => {
    const canvas = ref.current!,
      c = canvas.getContext("2d")!;
    const size = quality === "eco" ? 202 : quality === "high" ? 606 : 404;
    canvas.width = canvas.height = size;
    c.scale(size / 404, size / 404);
    const palette = Array.from(
      { length: 16 },
      (_, k) =>
        `hsl(${nodes[i].url.startsWith("/analysis/") ? 199 + k * 0.9 : nodes[i].url.startsWith("/functional/") ? 155 + k : 250 + k * 1.2} ${night ? 87 : 66}% ${(night ? 47 : 23) + k * 2.85}%)`,
    );
    for (const v of mapCell(i)) {
      const s = v.s * 1.27;
      c.fillStyle = palette[v.shade];
      c.fillRect(Math.round(v.x - s / 2), Math.round(v.y - s / 2), s, s);
    }
  }, [i, night, quality]);
  return <canvas className="fibres" ref={ref} aria-hidden />;
});
const compact =
  "(max-width: 700px) and (orientation: portrait), (max-aspect-ratio: 4/5)";
const getInitial = () =>
  byId.get(new URLSearchParams(location.search).get("topic") ?? "")?.id ?? "";
export default function Knowledge() {
  const t = useText(),
    panel = useApp((s) => s.panel);
  const [tall, orient] = useState(() => matchMedia(compact).matches),
    [current, set] = useState(getInitial);
  const frame = useRef<HTMLDivElement>(null),
    world = useRef<HTMLDivElement>(null);
  const camera = useRef<ReturnType<typeof makeCamera> | null>(null);
  const [hint, hover] = useState("");
  const path = pathTo(current);
  const selected = byId.get(current);
  const [width, height] = tall ? [445, 966] : [1290, 785];
  const coord = (v: Vertex) => (tall ? v.tall : v.wide);
  const onPath = (v: Vertex) => !selected || path.includes(v);
  function choose(id: string) {
    set(id);
    hover("");
    history.replaceState(
      history.state,
      "",
      "/map" + (id ? "?topic=" + id : ""),
    );
    camera.current?.fit(pathTo(id).map(coord));
  }
  function enter(v: Vertex, lesson?: string) {
    camera.current?.fly(coord(v), () =>
      go(v.url + (lesson ? "/" + lesson : "")),
    );
  }
  useLayoutEffect(() => {
    const cam = makeCamera(frame.current!, world.current!, width, height, tall);
    camera.current = cam;
    if (selected && history.state?.from && !quietMotion())
      cam.arrive(coord(selected));
    else if (selected) cam.fit(path.map(coord), 0);
    viewReady();
    return () => {
      cam.dispose();
      camera.current = null;
    };
  }, [tall]);
  useEffect(() => {
    const screen = matchMedia(compact),
      rotate = () => orient(screen.matches);
    screen.addEventListener("change", rotate);
    return () => screen.removeEventListener("change", rotate);
  }, []);
  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape" && !panel && !e.defaultPrevented) {
        if (selected) choose("");
        else leaveMap();
      }
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [panel, selected, tall]);
  return (
    <section className="knowledge wrap" data-tall={tall} data-paused={!!panel}>
      <div className="netHeading">
        <div>
          <small>
            <Network />
            {nodes.length + t(" тем　/　") + lessons + t(" уроков| уроків")}
          </small>
          <h1>{t("Карта знаний|Карта знань")}</h1>
        </div>
        <div className="netLegend">
          <span>{t("Математический анализ|Математичний аналіз")}</span>
          <span>{t("Алгебра и геометрия|Алгебра й геометрія")}</span>
          <span>{t("Функциональный анализ|Функціональний аналіз")}</span>
        </div>
        <div className="netTools">
          <LiquidKey
            title={t("Отдалить|Віддалити")}
            aria-label={t("Отдалить|Віддалити")}
            onClick={() => camera.current?.zoom(1 / 1.42)}
          >
            <Minus />
          </LiquidKey>
          <output aria-label={t("Масштаб")}>100%</output>
          <LiquidKey
            title={t("Приблизить|Наблизити")}
            aria-label={t("Приблизить|Наблизити")}
            onClick={() =>
              camera.current?.zoom(1.42, selected ? coord(selected) : undefined)
            }
          >
            <Plus />
          </LiquidKey>
          <LiquidKey
            title={t("Вся сеть|Уся мережа")}
            aria-label={t("Вся сеть|Уся мережа")}
            onClick={() => camera.current?.fit()}
          >
            <Scan />
          </LiquidKey>
        </div>
      </div>
      <div
        ref={frame}
        className="netFrame"
        tabIndex={0}
        role="region"
        aria-label={t("Масштабируемая сеть тем|Масштабована мережа тем")}
        onClick={(e) => {
          if (!(e.target as Element).closest("button") && selected) choose("");
        }}
      >
        <div className="netWorld" ref={world} style={{ width, height }}>
          <svg
            width={width}
            height={height}
            className="networkEdges"
            aria-hidden
          >
            {nodes.flatMap((v, i) =>
              v.needs.map((k, j) => {
                const a = byId.get(k)!,
                  active = !!selected && onPath(v) && onPath(a);
                const offset = tall
                  ? v.id === "complex" && k === "intro"
                    ? 114
                    : v.id === "eigen" && k === "matrices"
                      ? -61
                      : i % 2
                        ? 28
                        : -26
                  : v.id === "complex" && k === "intro"
                    ? 162
                    : v.id === "eigen" && k === "matrices"
                      ? -125
                      : v.id === "planes" && k === "systems"
                        ? -94
                        : i % 2
                          ? 63
                          : -61;
                const d = link(coord(a), coord(v), offset);
                return (
                  <g
                    key={k + v.id}
                    data-link={k + "-" + v.id}
                    data-lit={active}
                    data-dim={!onPath(v)}
                    style={
                      {
                        "--delay": -i * 0.36 - j * 0.12 + "s",
                        "--seq": 0.12 * path.indexOf(a) + "s",
                      } as CSSProperties
                    }
                  >
                    <path d={d} className="axonHalo" />
                    <path
                      d={link(coord(a), coord(v), offset + 18)}
                      className="fineAxon"
                    />
                    <path
                      d={link(coord(a), coord(v), offset - 14)}
                      className="fineAxon"
                    />
                    <path d={d} className="axon" />
                    <path d={d} className="discharge" pathLength={100} />
                    {active && (
                      <path
                        key={current}
                        d={d}
                        className="traceAxon"
                        pathLength={100}
                      />
                    )}
                  </g>
                );
              }),
            )}
          </svg>
          {nodes.map((v, i) => {
            const [x, y] = coord(v),
              list = topics[v.url].lessons;
            const order = path.indexOf(v),
              active = selected === v;
            return (
              <div
                className="cluster"
                key={v.id}
                style={
                  {
                    left: x,
                    top: y,
                    "--lag": -i * 0.763 + "s",
                  } as CSSProperties
                }
                data-id={v.id}
                data-area={nodes[i].url.split("/")[1]}
                data-dim={!onPath(v)}
                data-active={active}
                data-lit={order >= 0}
              >
                <button
                  className="synapse"
                  aria-pressed={active}
                  aria-label={t(topics[v.url].title)}
                  title={t(topics[v.url].title)}
                  onClick={() =>
                    active ? camera.current?.focusTopic(coord(v)) : choose(v.id)
                  }
                >
                  <Neuropil i={i} />
                  <span className="soma" aria-hidden>
                    {v.symbol}
                  </span>
                  <span className="netName">
                    {order >= 0 && <b>{order + 1}</b>}
                    {t(v.name)}
                  </span>
                </button>
                {list.map((l, j) => {
                  const a =
                    -Math.PI / 2 +
                    (j - (list.length - 1) / 2) *
                      Math.min(0.91, 4.4 / Math.max(1, list.length - 1));
                  const radius = tall ? 46 : 72;
                  return (
                    <button
                      className="satellite"
                      key={l.id}
                      style={
                        {
                          left: radius * Math.cos(a),
                          top: radius * Math.sin(a),
                          "--turn": a + "rad",
                          "--radius": radius + "px",
                        } as CSSProperties
                      }
                      title={t(l.title)}
                      aria-label={t(l.title)}
                      tabIndex={-1}
                      onPointerEnter={() => hover(l.title)}
                      onPointerLeave={() => hover("")}
                      onFocus={() => hover(l.title)}
                      onBlur={() => hover("")}
                      onClick={() => enter(v, l.id)}
                    >
                      <i />
                      <span>{j + 1}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      <div className="netFoot">
        {selected ? (
          <>
            <div className="routeInfo">
              <small>{t("Рекомендуемый путь|Рекомендований шлях")}</small>
              <div className="netPath">
                {path.map((v, i) => (
                  <span key={v.id}>
                    {i > 0 && <ChevronRight />}
                    <button
                      aria-current={v === selected ? "step" : undefined}
                      onClick={() => choose(v.id)}
                    >
                      {t(v.name)}
                    </button>
                  </span>
                ))}
              </div>
            </div>
            <div className="netGo">
              <LiquidKey className="primary" onClick={() => enter(selected)}>
                {t("К урокам|До уроків")}
                <ArrowRight />
              </LiquidKey>
              <LiquidKey
                onClick={() => choose("")}
                aria-label={t("Снять выделение|Зняти виділення")}
              >
                <X />
              </LiquidKey>
            </div>
          </>
        ) : (
          <>
            <span>
              <Orbit />
              {t(
                "Выбери тему, чтобы увидеть путь к ней|Вибери тему, щоб побачити шлях до неї",
              )}
            </span>
            <span>
              <Move />
              {t(
                "Тяни карту · Приближай для выбора урока|Тягни карту · Наближай для вибору уроку",
              )}
            </span>
          </>
        )}
        {hint && <div className="lessonTip">{t(hint)}</div>}
      </div>
    </section>
  );
}
