import { quietMotion, useQuietMotion } from "../app/preferences";
import { LiquidKey, LiquidSurface } from "../app/LiquidKey";
import { viewReady } from "../app/ready";
import { KeyIcon } from "../app/KeyIcon";
import { Topics } from "./Topics";
import { ingress } from "./ingress";
import { Wiring } from "./Puzzle";
import {
  Component,
  lazy,
  Suspense,
  useState,
  useCallback,
  useLayoutEffect,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { ArrowUpRight, MoveHorizontal, RotateCcw } from "lucide-react";
import { go, sections, topics, useApp, useText, pilot } from "../app/model";
import gsap from "gsap";
import "./atlas.css";
const Cortex = lazy(() => import("./Cortex"));
class OptionalCanvas extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export function Atlas() {
  const { section, path } = useApp(),
    t = useText();
  const [active, set] = useState(-1),
    [ready, mark] = useState(false),
    [version, reset] = useState(0);
  const loaded = useCallback(() => {
    mark(true);
    viewReady();
  }, []);
  const off = useQuietMotion();
  const [live, enable] = useState(false);
  const [launch, setLaunch] = useState(-1);
  const motion = useRef<(() => void) | null>(null);
  function enter(i: number, x?: number, y?: number) {
    if (motion.current) return;
    if (quietMotion()) {
      go(sections[i].path);
      return;
    }
    void import("./Globe");
    setLaunch(i);
    set(i);
    motion.current = ingress(
      root.current!,
      i,
      () => go(sections[i].path),
      x,
      y,
    );
  }
  useLayoutEffect(() => {
    if (off && launch >= 0) {
      motion.current?.();
      motion.current = null;
      go(sections[launch].path);
    }
  }, [off, launch]);
  useLayoutEffect(() => {
    setLaunch(-1);
    return () => {
      motion.current?.();
      motion.current = null;
    };
  }, [path]);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce), (hover:none)");
    const update = () => {
      mark(false);
      const interactive =
        !off &&
        !m.matches &&
        !!document.createElement("canvas").getContext("webgl2");
      enable(interactive);
      if (!interactive && useApp.getState().state === "BRAIN_OVERVIEW") {
        const image = root.current?.querySelector("img");
        if (image) void image.decode().then(viewReady, viewReady);
        else viewReady();
      }
    };
    update();
    const fallback = useApp.getState().section
      ? undefined
      : setTimeout(viewReady, 3500);
    m.addEventListener("change", update);
    return () => {
      clearTimeout(fallback);
      m.removeEventListener("change", update);
    };
  }, [off]);
  useLayoutEffect(() => {
    if (!section) set(-1);

    if (quietMotion()) return;
    const ctx = gsap.context(() => {
      if (!section)
        gsap.from(".zone", {
          opacity: 0,
          y: 18,
          duration: 0.75,
          stagger: 0.08,
          clearProps: "all",
        });
    }, root);
    return () => ctx.revert();
  }, [path, off]);
  const topic = topics[pilot];
  return (
    <div
      className={"atlas " + (section ? "insideArea" : "")}
      ref={root}
      data-launching={launch >= 0}
    >
      <div
        data-touching={active !== -1}
        className={"sculpture " + (ready && live ? "rendered" : "")}
      >
        <div className="brainView">
          <img alt="" src="/frost.webp" />
          {(!live || !ready) && !section && (
            <div className="touchBrain" aria-hidden>
              <svg
                className="touchSignals"
                viewBox="0 0 600 300"
                preserveAspectRatio="none"
              >
                <rect
                  x="0"
                  y="195"
                  width="600"
                  height="105"
                  fill="#039896"
                  opacity=".25"
                />
                <path
                  d="M0 195H600"
                  stroke="#046a74"
                  strokeWidth="2"
                  opacity=".55"
                />
                <Wiring index={0} />
                <g transform="translate(300 0)">
                  <Wiring index={1} />
                </g>
              </svg>
              {sections.map((s, i) => (
                <button
                  key={s.path}
                  tabIndex={-1}
                  onPointerOver={() => set(i)}
                  onPointerLeave={() => set(-1)}
                  onClick={() => enter(i)}
                />
              ))}
            </div>
          )}
          {live && (ready || !section) && (
            <OptionalCanvas>
              <Suspense fallback={null}>
                <Cortex
                  key={version}
                  active={launch >= 0 ? launch : active}
                  highlight={set}
                  loaded={loaded}
                  burst={section || launch >= 0 ? 1 : 0}
                  enter={enter}
                />
              </Suspense>
            </OptionalCanvas>
          )}
        </div>
      </div>
      {!section ? (
        <div className="atlasUi">
          <h1 className="sr-only">
            {t("Разделы математики|Розділи математики")}
          </h1>
          <div className="zones">
            {sections.map((s, i) => (
              <button
                key={s.path}
                className={"zone zone" + i}
                data-lit={active === i}
                onPointerOver={() => set(i)}
                onPointerLeave={() => set(-1)}
                onFocus={() => set(i)}
                onBlur={() => set(-1)}
                onClick={() => enter(i)}
              >
                <small className="liquidKey">
                  <LiquidSurface />
                  <i />0{i + 1}　/　{t("Раздел|Розділ")}
                </small>
                <strong>
                  {t(s.title)} <ArrowUpRight />
                </strong>
                <svg
                  className="lead"
                  viewBox="0 0 160 60"
                  preserveAspectRatio="none"
                  fill="none"
                >
                  <path d="M0 1H102L157 56" stroke="currentColor" />
                  <rect
                    x="153"
                    y="52"
                    width="8"
                    height="8"
                    fill="currentColor"
                  />
                </svg>
              </button>
            ))}
          </div>
          <div className="dock">
            <LiquidKey className="mapLink" onClick={() => go(pilot)}>
              <KeyIcon name="path" />
              {t("Пределы|Границі")}
              <ArrowUpRight />
            </LiquidKey>
            <LiquidKey
              className="primary"
              onClick={() => go(pilot + "/" + topic.lessons[0].id)}
            >
              {t("Начать урок|Почати урок")}
              <KeyIcon name="arrow" />
            </LiquidKey>
          </div>
          {live && ready && (
            <LiquidKey
              className="reset"
              onClick={() => {
                reset((v) => v + 1);
                mark(false);
                set(-1);
              }}
            >
              <RotateCcw />
              {t("Сбросить вид|Скинути вигляд")}
            </LiquidKey>
          )}
          <div className="move">
            {live && ready ? (
              <>
                <MoveHorizontal />
                {t("Тяните для вращения|Тягніть для обертання")}
              </>
            ) : (
              t("Выберите раздел|Виберіть розділ")
            )}
          </div>
        </div>
      ) : (
        <Topics key={path} />
      )}
    </div>
  );
}
