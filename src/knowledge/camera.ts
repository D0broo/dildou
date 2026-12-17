import { quietMotion, usePrefs } from "../app/preferences";
import { clamp } from "../app/motion";
import type { XY } from "./paths";
type Camera = { x: number; y: number; k: number };
const dist = ([a, b]: XY, [x, y]: XY) => Math.hypot(a - x, b - y);
const mid = ([a, b]: XY, [x, y]: XY): XY => [(a + x) / 2, (b + y) / 2];
export function makeCamera(
  frame: HTMLElement,
  world: HTMLElement,
  width: number,
  height: number,
  tall: boolean,
) {
  let w = 0,
    h = 0,
    base = 1,
    raf = 0,
    dragged = false,
    flight = false;
  let camera: Camera = { x: 0, y: 0, k: 1 };
  const fingers = new Map<number, XY>();
  const output = frame.parentElement!.querySelector("output")!;
  const draw = (v: Camera) => {
    camera = v;
    const { x, y, k } = v,
      s = k * base;
    world.style.transform = `translate3d(${x}px,${y}px,0) scale(${s})`;
    // Keep topic captions readable at overview scale and compact at close range.
    const font = Math.min(
      tall ? 14 : 17,
      Math.max(tall ? 9 : 11, s * (tall ? 15 : 16)),
    );
    world.style.setProperty("--label", font / s + "px");
    world.style.setProperty("--unit", String(1 / s));
    world.dataset.distant = String(k < 0.77);
    const detail = k > 1.52;
    if ((world.dataset.detail === "true") !== detail) {
      world.dataset.detail = String(detail);
      world.querySelectorAll<HTMLElement>(".satellite").forEach((el) => {
        el.tabIndex = detail ? 0 : -1;
      });
    }
    output.value = Math.round(k * 100) + "%";
  };
  function stop() {
    cancelAnimationFrame(raf);
  }
  function move(to: Camera, ms = 0, done?: () => void) {
    stop();
    if (!flight) {
      const m = Math.min(90, w * 0.16, h * 0.2);
      to.x = Math.min(w - m, Math.max(m - width * base * to.k, to.x));
      to.y = Math.min(h - m, Math.max(m - height * base * to.k, to.y));
    }
    if (!ms || quietMotion()) {
      draw(to);
      done?.();
      return;
    }
    const from = camera,
      t0 = performance.now();
    function tick(now: number) {
      const u = quietMotion() ? 1 : clamp((now - t0) / ms);
      const f = u * u * u * (10 + u * (6 * u - 15));
      const k = from.k * (to.k / from.k) ** f;
      const t =
        Math.abs(to.k - from.k) < 0.001 ? f : (k - from.k) / (to.k - from.k);
      draw({
        k,
        x: from.x + (to.x - from.x) * t,
        y: from.y + (to.y - from.y) * t,
      });
      if (u < 1) raf = requestAnimationFrame(tick);
      else done?.();
    }
    raf = requestAnimationFrame(tick);
  }
  function fit(points: XY[] = [], ms = 580) {
    if (flight) return;
    let x = width / 2,
      y = height / 2,
      k = 1;
    if (points.length > 1) {
      const xs = points.map((p) => p[0]),
        ys = points.map((p) => p[1]);
      x = (Math.min(...xs) + Math.max(...xs)) / 2;
      y = (Math.min(...ys) + Math.max(...ys)) / 2 + 12;
      k = Math.min(
        1.38,
        w / base / (Math.max(...xs) - Math.min(...xs) + (tall ? 221 : 296)),
        h / base / (Math.max(...ys) - Math.min(...ys) + (tall ? 142 : 205)),
      );
    }
    // Use any spare room to centre the recommended route while retaining all topics.
    k = Math.min(k, 1);
    const pan = (space: number, total: number, mid: number) => {
      const margin = Math.max(0, space - total * base * k);
      return Math.max(0, Math.min(margin, space / 2 - mid * base * k));
    };
    move({ x: pan(w, width, x), y: pan(h, height, y), k }, ms);
  }
  function resize() {
    if (flight) return;
    w = frame.clientWidth;
    h = frame.clientHeight;
    if (!w || !h) return;
    base = Math.min(w / width, h / height);
    fit([], 0);
  }
  function zoom(factor: number, at: XY = [w / 2, h / 2], pivot = at, ms = 0) {
    if (flight) return;
    const k = Math.max(0.54, Math.min(5.5, camera.k * factor)),
      scale = k / camera.k;
    move(
      {
        k,
        x: at[0] + (camera.x - pivot[0]) * scale,
        y: at[1] + (camera.y - pivot[1]) * scale,
      },
      ms,
    );
  }
  function focusTopic([x, y]: XY, k = 2.65, ms = 510) {
    if (flight) return;
    move({ x: w / 2 - x * k * base, y: h / 2 - y * k * base, k }, ms);
  }
  function arrive(p: XY) {
    focusTopic(p, 1 + (2.3 * usePrefs.getState().effects) / 100, 0);
    fit([], 850);
  }
  function fly([x, y]: XY, done: () => void) {
    if (flight) return;
    flight = true;
    frame.dataset.flying = "true";
    const k = Math.min(
      8,
      camera.k +
        Math.max(1, camera.k * 0.7) * usePrefs.getState().effects * 0.055,
    );
    move({ x: w / 2 - x * k * base, y: h / 2 - y * k * base, k }, 675, done);
  }
  function point(e: MouseEvent): XY {
    const r = frame.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  function wheel(e: WheelEvent) {
    if (e.ctrlKey && !e.deltaY) return;
    e.preventDefault();
    zoom(
      Math.exp(
        Math.max(
          -0.34,
          Math.min(0.34, -e.deltaY * (e.deltaMode ? 0.032 : 0.0024)),
        ),
      ),
      point(e),
    );
  }
  let start: XY = [0, 0];
  function down(e: PointerEvent) {
    if (e.button !== 0 || flight) return;
    stop();
    if (!fingers.size) {
      dragged = false;
      start = point(e);
    } else dragged = true;
    fingers.set(e.pointerId, point(e));
    (e.target as Element).setPointerCapture(e.pointerId);
  }
  function drag(e: PointerEvent) {
    if (!fingers.has(e.pointerId) || flight) return;
    const before = [...fingers.values()],
      p = point(e);
    if (!dragged && dist(start, p) < 5) return;
    dragged = true;
    frame.dataset.moving = "true";
    fingers.set(e.pointerId, p);
    const after = [...fingers.values()];
    if (after.length === 1) zoom(1, p, before[0]);
    else if (after.length === 2)
      zoom(
        dist(after[0], after[1]) / Math.max(1, dist(before[0], before[1])),
        mid(after[0], after[1]),
        mid(before[0], before[1]),
      );
  }
  function up(e: PointerEvent) {
    fingers.delete(e.pointerId);
    if (!fingers.size) delete frame.dataset.moving;
  }
  function click(e: MouseEvent) {
    if ((dragged && e.detail) || flight) {
      e.preventDefault();
      e.stopPropagation();
    }
  }
  function keys(e: KeyboardEvent) {
    if (flight) return;
    const x = Number(e.key === "ArrowLeft") - Number(e.key === "ArrowRight"),
      y = Number(e.key === "ArrowUp") - Number(e.key === "ArrowDown");
    if (x || y)
      move({ ...camera, x: camera.x + x * 100, y: camera.y + y * 100 }, 160);
    else if (e.key === "+" || e.key === "=")
      zoom(1.4, undefined, undefined, 240);
    else if (e.key === "-") zoom(1 / 1.4, undefined, undefined, 240);
    else if (e.key === "Home") fit();
    else return;
    e.preventDefault();
  }
  function focus(e: FocusEvent) {
    if (flight) return;
    const el = e.target as HTMLElement;
    if (el === frame || !el.matches(":focus-visible")) return;
    const r = el.getBoundingClientRect(),
      v = frame.getBoundingClientRect();
    if (
      r.bottom > v.bottom ||
      r.top < v.top ||
      r.left < v.left ||
      r.right > v.right
    )
      move(
        {
          ...camera,
          x: camera.x + v.left + w / 2 - r.left - r.width / 2,
          y: camera.y + v.top + h / 2 - r.top - r.height / 2,
        },
        180,
      );
  }
  resize();
  const obs = new ResizeObserver(() => {
    if (w !== frame.clientWidth || h !== frame.clientHeight) resize();
  });
  obs.observe(frame);
  frame.addEventListener("wheel", wheel, { passive: false });
  frame.addEventListener("pointerdown", down);
  frame.addEventListener("pointermove", drag);
  frame.addEventListener("lostpointercapture", up);
  frame.addEventListener("pointerup", up);
  frame.addEventListener("pointercancel", up);
  frame.addEventListener("click", click, true);
  frame.addEventListener("keydown", keys);
  frame.addEventListener("focusin", focus);
  return {
    fit,
    arrive,
    focusTopic,
    zoom: (factor: number, p?: XY) =>
      p
        ? focusTopic(p, Math.min(5.5, camera.k * factor), 300)
        : zoom(factor, undefined, undefined, 260),
    fly,
    dispose() {
      stop();
      obs.disconnect();
      frame.removeEventListener("wheel", wheel);
      frame.removeEventListener("pointerdown", down);
      frame.removeEventListener("pointermove", drag);
      frame.removeEventListener("lostpointercapture", up);
      frame.removeEventListener("pointerup", up);
      frame.removeEventListener("pointercancel", up);
      frame.removeEventListener("click", click, true);
      frame.removeEventListener("keydown", keys);
      frame.removeEventListener("focusin", focus);
    },
  };
}
