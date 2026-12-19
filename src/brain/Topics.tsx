import { quietMotion, usePrefs, useQuietMotion } from "../app/preferences";
import { LiquidKey, LiquidSurface } from "../app/LiquidKey";
import { viewReady } from "../app/ready";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  LockKeyhole,
  RotateCcw,
  MoveHorizontal,
} from "lucide-react";
import gsap from "gsap";
import { useApp, useText, go, sections, topics } from "../app/model";
import { fracture } from "./Fracture";
import type { createGlobe } from "./Globe";
import { globeCanvas } from "./globeCanvas";
import "./topics.css";

export function Topics() {
  const { section } = useApp(),
    t = useText();
  const entries = section!.entries;
  const first = section === sections[0];
  const glyphs = first
    ? ["∩", "lim", "∂", "∫"]
    : section?.path === "/functional"
      ? ["d", "T", "ℋ", "λ", "μ"]
      : ["Δ", "Σ", "→", "i", "∥", "⌀", "λ"];
  const [active, setActive] = useState(-1);
  const root = useRef<HTMLDivElement>(null),
    orb = useRef<HTMLDivElement>(null);
  const stage = useRef<ReturnType<typeof createGlobe> | null>(null);
  const flight = useRef<(() => void) | null>(null);
  const destination = useRef("");
  const quiet = useQuietMotion();
  useLayoutEffect(() => {
    if (quiet && flight.current) {
      flight.current();
      flight.current = null;
      go(destination.current);
    }
  }, [quiet]);
  const [ready, mark] = useState(false);
  function dive(index: number) {
    const u = entries[index]?.[0];
    if (!topics[u] || flight.current) return;
    if (quietMotion()) {
      go(u);
      return;
    }
    const box =
      stage.current?.bounds(index) ?? orb.current!.getBoundingClientRect();
    destination.current = u;
    const power = usePrefs.getState().effects / 75;
    const effect = fracture(index, glyphs[index] ?? "∗", box);
    const clock = { progress: 0 };
    const wrap = root.current!;
    wrap.dataset.diving = "true";
    const seq = gsap
      .timeline({ onComplete: () => go(u) })
      .to(
        wrap.querySelectorAll(".piece,.spinTools"),
        { opacity: 0, y: 14, duration: 0.24 },
        0,
      )
      .to(
        wrap.querySelector(".orb"),
        {
          opacity: 0,
          scale: 1.15 + 0.42 * power,
          rotation: power * (index % 2 ? 4 : -4),
          x: (innerWidth / 2 - box.x - box.width / 2) * 0.6 * power,
          y: (innerHeight / 2 - box.y - box.height / 2) * 0.6 * power,
          duration: 0.55,
          ease: "power2.in",
        },
        0,
      )
      .to(
        clock,
        {
          progress: 1,
          duration: 1.64,
          ease: "none",
          onUpdate: () => effect.draw(clock.progress),
        },
        0,
      );
    flight.current = () => {
      seq.revert();
      effect.remove();
      delete wrap.dataset.diving;
    };
  }
  useEffect(() => {
    let cancelled = false;
    const canvas = globeCanvas();
    orb.current!.appendChild(canvas);
    import("./Globe")
      .then(({ createGlobe }) => {
        if (cancelled) return;
        stage.current = createGlobe(
          canvas,
          glyphs,
          entries.map(([url]) => !!topics[url]),
          setActive,
          dive,
        );
        mark(true);
      })
      .catch((error) => console.error(error))
      .finally(() => {
        if (!cancelled) viewReady();
      });
    return () => {
      cancelled = true;
      stage.current?.stop();
      stage.current = null;
      canvas.remove();
      canvas.width = canvas.height = 1;
    };
  }, [section]);
  useLayoutEffect(
    () => () => {
      flight.current?.();
      flight.current = null;
    },
    [],
  );
  const split = Math.floor(entries.length / 2);
  const buttons = entries.map(([u, name], i) => (
    <button
      key={u}
      className="piece"
      data-lit={active === i}
      disabled={!topics[u]}
      // React synthesizes pointerenter before the canvas receives pointerleave.
      // Wait for pointerover so the old mesh cannot clear the new selection.
      onPointerOver={(e) => {
        if (
          e.relatedTarget instanceof Node &&
          e.currentTarget.contains(e.relatedTarget)
        )
          return;
        stage.current?.highlight(i);
      }}
      onPointerLeave={() => stage.current?.highlight(-1)}
      onFocus={() => stage.current?.highlight(i)}
      onBlur={() => stage.current?.highlight(-1)}
      onClick={() => dive(i)}
    >
      <small className="liquidKey">
        <LiquidSurface />
        <i />
        {String(i + 1).padStart(2, "0")}
        <span className="pieceAction">
          / {topics[u] ? t("К урокам|До уроків") : t("Позже|Згодом")}
        </span>
        {topics[u] ? <ArrowUpRight /> : <LockKeyhole />}
      </small>
      <strong>{t(topics[u]?.title || name)}</strong>
      <span className="leader" />
    </button>
  ));
  return (
    <section className="catalog wrap">
      <div className="scopeTitle">
        <small>
          {t("Раздел|Розділ")} 0{sections.indexOf(section!) + 1}
          {"　/　"}
          {t("Темы|Теми")} {String(entries.length).padStart(2, "0")}
        </small>
        <h1>{t(section!.title)}</h1>
      </div>
      <div className="pieces" ref={root}>
        <div className="orb" data-ready={ready} ref={orb}>
          <div className="orbitLines" aria-hidden>
            <i />
            <i />
            <i />
          </div>
        </div>
        <div className="topicColumn left">{buttons.slice(0, split)}</div>
        <div className="topicColumn right">{buttons.slice(split)}</div>
        <div className="spinTools">
          <span>
            <MoveHorizontal size={16} />
            {t("Тяните для вращения|Тягніть для обертання")}
          </span>
          <LiquidKey
            aria-label={t("Сбросить вид|Скинути вигляд")}
            onClick={() => stage.current?.reset()}
          >
            <RotateCcw size={16} />
          </LiquidKey>
        </div>
      </div>
    </section>
  );
}
