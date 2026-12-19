import { usePrefs } from "./preferences";
import {
  useId,
  useLayoutEffect,
  useRef,
  type ComponentPropsWithoutRef,
} from "react";

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

function springs(size: number) {
  const y = new Float32Array(size),
    v = new Float32Array(size);
  function step(
    x: number,
    spread: number,
    force: number,
    stiffness: number,
    dt: number,
  ) {
    let motion = 0;
    for (let i = 0; i < size; i++) {
      const delta = (i / (size - 1) - x) / spread;
      const target = force * Math.exp(-delta * delta);
      const tension = (y[i - 1] ?? y[i]) + (y[i + 1] ?? y[i]) - 2 * y[i];
      v[i] += ((target - y[i]) * stiffness + tension * 0.19 - v[i] * 0.21) * dt;
    }
    for (let i = 0; i < size; i++) {
      y[i] += v[i] * dt;
      motion = Math.max(motion, Math.abs(v[i]));
    }
    return motion;
  }
  function push(x: number, spread: number, power: number) {
    for (let i = 0; i < size; i++) {
      const d = (i / (size - 1) - x) / spread;
      v[i] = clamp(v[i] + power * (1 - 1.6 * d * d) * Math.exp(-d * d), -5, 5);
    }
  }
  function clear() {
    y.fill(0);
    v.fill(0);
  }
  return { y, step, push, clear };
}

function curve(
  start: number,
  end: number,
  samples: number,
  at: (i: number) => number,
) {
  const dx = (end - start) / samples;
  let path = "";
  for (let i = 0; i < samples; i++) {
    const x = start + dx * i;
    const a = at(i),
      b = at(i + 1);
    const m = (b - at(Math.max(i - 1, 0))) / 6,
      n = (at(Math.min(i + 2, samples)) - a) / 6;
    path +=
      "C" +
      [x + dx / 3, a + m, x + (2 * dx) / 3, b - n, x + dx, b]
        .map((n) => Math.round(n * 100) / 100)
        .join(" ");
  }
  return path;
}

export function LiquidSurface() {
  const id = useId();
  const surface = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const svg = surface.current!,
      host = svg.parentElement!,
      key = host.closest<HTMLElement>("button,summary")!;
    const [face, back, front, light] = Array.from(svg.querySelectorAll("path"));
    const glow = svg.querySelector("radialGradient")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const pin = host.classList.contains("pinFace");
    const samples = 14,
      water = springs(samples + 1),
      edge = springs(samples + 1);
    let w = 0,
      h = 0,
      x = 0.5,
      y = 0.5,
      hover = false,
      pressed = false,
      focused = false,
      frame = 0,
      last = 0;
    function draw() {
      if (!w || !h) return;
      const r = Math.min(w * 0.41, h * 0.38);
      const top = "M0 4H4V0H" + (w - 4) + "V4H" + w;
      function bottom() {
        const height = (i: number) =>
          h + clamp(edge.y[samples - i], -h * 0.13, 8);
        return (
          "V" +
          (h - r) +
          "Q" +
          w +
          " " +
          height(0) +
          " " +
          (w - r) +
          " " +
          height(0) +
          (edge.y.every((offset) => offset === 0)
            ? "H" + r
            : curve(w - r, r, samples, height)) +
          "Q0 " +
          height(samples) +
          " 0 " +
          (h - r) +
          "Z"
        );
      }
      const foot = bottom();
      face.setAttribute("d", top + foot);
      function wave(second: boolean) {
        const level = (i: number) => {
          const u = i / samples;
          const tide =
            h *
            (second ? 0.055 : 0.061) *
            Math.sin(u * 6.28 * (w < 70 ? 0.75 : 1.04) + (second ? 2.45 : 0.1));
          const shift = second ? edge.y[i] * 0.92 : water.y[i];
          return clamp(
            h * ((second ? 0.54 : 0.58) - (pin ? 0.09 : 0)) + tide + shift,
            h * 0.24,
            h * 0.69,
          );
        };
        return "M0 " + level(0) + curve(0, w, samples, level) + foot;
      }
      back.setAttribute("d", wave(true));
      const crest = wave(false);
      front.setAttribute("d", crest);
      light.setAttribute("d", crest);
      glow.setAttribute("cx", String(x));
      glow.setAttribute("cy", String(0.1 + y * 0.45));
    }
    function tick(now: number) {
      frame = 0;
      const dt = clamp((now - last) / 16.67, 0.2, 1.2);
      last = now;
      const spread = clamp(34 / w, 0.115, 0.39);
      const held = hover || focused;
      const pull = pressed
        ? h * 0.095
        : held
          ? -h * (0.09 + 0.13 * (1 - y))
          : 0;
      const a = water.step(x, spread, pull, 0.125, dt);
      const b = edge.step(
        x,
        spread * 1.25,
        pressed ? -2.5 : held ? 2 + 2 * y : 0,
        0.076,
        dt,
      );
      if (Math.max(a, b) > 0.018) frame = requestAnimationFrame(tick);
      else if (!held && !pressed) {
        reset();
        return;
      }
      draw();
    }
    function wake() {
      if (w && h && !frame && !(reduce.matches || !usePrefs.getState().effects))
        frame = requestAnimationFrame(tick);
    }
    function impulse(power: number) {
      if (reduce.matches || !usePrefs.getState().effects || !w || !h) return;
      const spread = clamp(28 / w, 0.12, 0.42);
      water.push(x, spread, power);
      edge.push(x, spread * 1.25, -power * 0.56);
      wake();
    }
    function move(e: PointerEvent) {
      if (
        reduce.matches ||
        !usePrefs.getState().effects ||
        key.matches(":disabled")
      )
        return;
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      const ny = clamp((e.clientY - rect.top) / rect.height, 0, 1);
      const speed = (ny - y) * h * 0.11 - Math.abs(nx - x) * w * 0.033;
      x = nx;
      y = ny;
      impulse(hover ? clamp(speed, -2, 2) : -h * 0.062);
      hover = true;
    }
    function down(e: PointerEvent) {
      if (
        e.button !== 0 ||
        reduce.matches ||
        !usePrefs.getState().effects ||
        key.matches(":disabled")
      )
        return;
      move(e);
      pressed = true;
      impulse(h * 0.085);
    }
    function up(e: PointerEvent) {
      if (!pressed) return;
      pressed = false;
      if (e.pointerType === "touch") hover = false;
      impulse(-h * 0.064);
    }
    function leave() {
      if (!hover && !pressed) return;
      pressed = hover = false;
      impulse(1.7);
    }
    function focus() {
      if (
        !key.matches(":focus-visible") ||
        reduce.matches ||
        !usePrefs.getState().effects
      )
        return;
      focused = true;
      x = y = 0.5;
      impulse(-2.2);
    }
    function blur() {
      focused = false;
      pressed = false;
      wake();
    }
    function keyboard(e: KeyboardEvent) {
      if (
        !focused ||
        e.repeat ||
        reduce.matches ||
        !usePrefs.getState().effects ||
        (e.key !== " " && e.key !== "Enter")
      )
        return;
      pressed = e.type === "keydown";
      impulse(pressed ? h * 0.085 : -h * 0.064);
    }
    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      pressed = hover = focused = false;
      x = y = 0.5;
      water.clear();
      edge.clear();
      draw();
    }
    const size = new ResizeObserver(() => {
      w = host.clientWidth;
      h = host.clientHeight;
      if (!w || !h) reset();
      else draw();
    });
    size.observe(host);
    const controller = new AbortController();
    const options = { signal: controller.signal };
    key.addEventListener("pointerenter", move, options);
    key.addEventListener("pointermove", move, options);
    key.addEventListener("pointerdown", down, options);
    key.addEventListener("pointerup", up, options);
    key.addEventListener("pointercancel", leave, options);
    key.addEventListener("pointerleave", leave, options);
    key.addEventListener("focus", focus, options);
    key.addEventListener("blur", blur, options);
    key.addEventListener("keydown", keyboard, options);
    key.addEventListener("keyup", keyboard, options);
    reduce.addEventListener("change", reset, options);
    const unsubscribe = usePrefs.subscribe((next, prev) => {
      if (!next.effects && prev.effects) reset();
    });
    return () => {
      unsubscribe();
      controller.abort();
      size.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <svg
      ref={surface}
      aria-hidden="true"
      focusable="false"
      className="liquidSkin"
    >
      <defs>
        <linearGradient id={id + "-pool"} x2="0.88" y2="0.56">
          <stop stopColor="var(--surf)" />
          <stop offset=".58" stopColor="var(--tide)" />
          <stop offset="1" stopColor="var(--deep-water)" />
        </linearGradient>
        <radialGradient id={id + "-spark"} r=".52">
          <stop stopColor="white" stopOpacity=".78" />
          <stop offset="1" stopColor="var(--surf)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path fill="var(--face)" />
      <path fill="var(--foam)" />
      <path className="water" fill={"url(#" + id + "-pool)"} />
      <path fill={"url(#" + id + "-spark)"} />
    </svg>
  );
}

export function LiquidKey({
  children,
  className = "",
  ...props
}: ComponentPropsWithoutRef<"button">) {
  return (
    <button {...props} className={"liquidKey " + className}>
      {children}
      <LiquidSurface />
    </button>
  );
}
