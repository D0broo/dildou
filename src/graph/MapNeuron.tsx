import { usePrefs, pixelCap } from "../app/preferences";
import { useApp } from "../app/model";
import { useLayoutEffect, useRef } from "react";
import { smooth } from "../app/motion";
import { neuronSurface } from "./surface";
import { mapCell, type Voxel } from "./voxels";

export type WaveListeners = Map<number, (progress: number) => void>;

const size = 404,
  center = size / 2;
const band = 0.079;

type Displacement = {
  dx: number;
  dy: number;
  amount: number;
  toX: number;
  toY: number;
  strength: number;
  jitterX: number;
  jitterY: number;
};

function particle(v: Voxel): Displacement {
  const angle = v.x * 17.13 + v.y * 3.95 + v.z * 5.67;
  const reach = 8 + 7 * (0.5 + 0.5 * Math.sin(v.z * 21.76));
  return {
    dx: 0,
    dy: 0,
    amount: 0,
    toX: 0,
    toY: 0,
    strength: 0,
    jitterX: Math.cos(angle) * reach,
    jitterY: Math.sin(angle) * reach,
  };
}

export function MapNeuron({
  index,
  waves,
}: {
  index: number;
  waves: WaveListeners;
}) {
  const quality = usePrefs((s) => s.quality),
    off = usePrefs((s) => !s.effects);
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!,
      host = el.parentElement!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const cubes = mapCell(index);
    const density = Math.min(
      pixelCap[quality],
      Math.max(1, (el.clientWidth * devicePixelRatio) / size),
    );
    const { c, paint, restore, aura } = neuronSurface(
      el,
      cubes,
      size,
      size,
      density,
    );
    const bins: Voxel[][] = [];
    for (const v of cubes) (bins[Math.floor(v.phase * 64)] ??= []).push(v);
    const trail = new Map<Voxel, Displacement>();
    let progress = 0,
      visible = false,
      frame = 0,
      last = 0;
    let pending: PointerEvent | null = null;
    let bounds: DOMRect | undefined,
      rotation: DOMMatrixReadOnly,
      measured = 0;
    function invalidate() {
      bounds = undefined;
    }
    let hovered = false,
      moved = false;
    let x = center,
      y = center,
      prevX = center,
      prevY = center;

    function light(v: Voxel, px: number, py: number, width: number) {
      const d = Math.abs(progress - v.phase);
      if (d >= band) return;
      const power = (1 - d / band) * Math.min(1, progress * 12);
      if (v.part === 0 && power > 0.72) aura(px, py, 11, power * 0.35);
      c.globalAlpha = Math.min(1, 1.8 * power);
      paint(c, v, power > 0.69 ? 17 : 16, px, py, width + 2.5 * power);
      c.globalAlpha = 1;
    }

    function draw() {
      restore();
      if (trail.size) {
        // Repaint only the affected patch, preserving the depth order and
        // leaving the rest of the cached neuron completely untouched.
        let left = size,
          right = 0,
          top = size,
          bottom = 0;
        for (const [v, p] of trail) {
          left = Math.min(left, v.x, v.x + p.dx);
          right = Math.max(right, v.x, v.x + p.dx);
          top = Math.min(top, v.y, v.y + p.dy);
          bottom = Math.max(bottom, v.y, v.y + p.dy);
        }
        const x0 = Math.floor(left - 6),
          y0 = Math.floor(top - 6);
        const width = Math.ceil(right + 6) - x0,
          height = Math.ceil(bottom + 6) - y0;
        c.save();
        c.beginPath();
        c.rect(x0, y0, width, height);
        c.clip();
        c.clearRect(x0, y0, width, height);
        for (const v of cubes) {
          if (
            v.x < left - 12 ||
            v.x > right + 12 ||
            v.y < top - 12 ||
            v.y > bottom + 12
          )
            continue;
          const p = trail.get(v);
          if (p)
            paint(
              c,
              v,
              v.shade,
              v.x + p.dx,
              v.y + p.dy,
              v.s * 1.29 * (1 - 0.46 * p.amount),
            );
          else paint(c, v, v.shade);
        }
        c.restore();
      }
      const lit = progress > 0 && !(off || reduced.matches);
      if (lit) {
        for (
          let i = Math.max(0, Math.floor((progress - band) * 64));
          i <= (progress + band) * 64;
          i++
        ) {
          const batch = bins[i];
          if (!batch) continue;
          for (const v of batch) {
            const p = trail.get(v);
            if (p)
              light(
                v,
                v.x + p.dx,
                v.y + p.dy,
                v.s * 1.29 * (1 - 0.46 * p.amount),
              );
            else light(v, v.x, v.y, v.s * 1.29);
          }
        }
      }
      const flash = lit ? Math.sin(Math.PI * Math.min(1, progress / 0.32)) : 0;
      const r = 22 + 13 * flash;
      aura(center, center, r * 1.9, 0.7);
      aura(center, center, r, 1);
    }

    // Use the swept pointer segment so quick strokes don't skip a branch.
    function sample() {
      for (const p of trail.values()) p.strength = 0;
      if (!hovered) return;
      const vx = x - prevX,
        vy = y - prevY;
      const len2 = vx * vx + vy * vy;
      const radius = 40;
      const left = Math.min(prevX, x) - radius,
        right = Math.max(prevX, x) + radius;
      const top = Math.min(prevY, y) - radius,
        bottom = Math.max(prevY, y) + radius;
      for (const v of cubes) {
        if (v.x < left || v.x > right || v.y < top || v.y > bottom) continue;
        const u = len2
          ? Math.max(
              0,
              Math.min(1, ((v.x - prevX) * vx + (v.y - prevY) * vy) / len2),
            )
          : 1;
        const dx = v.x - (prevX + vx * u),
          dy = v.y - (prevY + vy * u);
        const dist2 = dx * dx + dy * dy;
        if (dist2 >= radius * radius) continue;
        let p = trail.get(v);
        if (!p) {
          p = particle(v);
          trail.set(v, p);
        }
        p.strength = 1 - smooth(4, radius, Math.sqrt(dist2));
        p.toX = (p.jitterX + 1.35 * dx) * p.strength;
        p.toY = (p.jitterY + 1.35 * dy) * p.strength;
      }
      prevX = x;
      prevY = y;
      moved = len2 > 0;
    }

    function covered() {
      const { lesson, panel } = useApp.getState();
      return !!(lesson || panel);
    }
    function schedule() {
      if (
        !frame &&
        visible &&
        !covered() &&
        !document.hidden &&
        !(off || reduced.matches)
      )
        frame = requestAnimationFrame(tick);
    }
    function tick(now: number) {
      frame = 0;
      const dt = Math.min(40, now - last);
      last = now;
      if (pending) {
        locate(pending, now);
        pending = null;
      }
      if (moved) sample();
      let animating = false;
      const decay = 1 - Math.exp(-dt / 88);
      const rise = 1 - Math.exp(-dt / 38);
      for (const [v, p] of trail) {
        const falling = p.strength === 0;
        const dx = (falling ? 0 : p.toX) - p.dx;
        const dy = (falling ? 0 : p.toY) - p.dy;
        const da = p.strength - p.amount;
        if (Math.abs(dx) + Math.abs(dy) + Math.abs(da) * 12 < 0.1) {
          if (falling) trail.delete(v);
          continue;
        }
        const step = falling ? decay : rise;
        p.dx += dx * step;
        p.dy += dy * step;
        p.amount += da * step;
        animating = true;
      }
      draw();
      if (animating || moved) schedule();
    }

    function move(e: PointerEvent) {
      if (e.pointerType === "touch" || off || reduced.matches) return;
      pending = e;
      schedule();
    }
    function locate(e: PointerEvent, now: number) {
      // Sample the slow floating transform separately from the pointer rate.
      if (!bounds || now - measured > 80) {
        bounds = el.getBoundingClientRect();
        rotation = new DOMMatrixReadOnly(getComputedStyle(el).transform);
        measured = now;
      }
      const box = bounds,
        matrix = rotation;
      if (!box.width || !box.height) return;
      const scale = size * (Math.abs(matrix.a) + Math.abs(matrix.b));
      const dx = ((e.clientX - box.left) / box.width - 0.5) * scale;
      const dy = ((e.clientY - box.top) / box.height - 0.5) * scale;
      x = center + matrix.a * dx + matrix.b * dy;
      y = center + matrix.c * dx + matrix.d * dy;
      if (!hovered) {
        prevX = x;
        prevY = y;
      }
      hovered = moved = true;
    }

    function leave() {
      invalidate();
      pending = null;
      hovered = false;
      moved = false;
      for (const p of trail.values()) p.strength = 0;
      if (trail.size) schedule();
    }
    function refresh() {
      if (!visible || covered() || document.hidden || off || reduced.matches) {
        cancelAnimationFrame(frame);
        frame = 0;
        trail.clear();
        leave();
      }
      if (visible && !covered() && !document.hidden) {
        draw();
        if (moved || pending) schedule();
      }
    }
    const unwatch = useApp.subscribe((state, prev) => {
      if (!!(state.lesson || state.panel) !== !!(prev.lesson || prev.panel))
        refresh();
    });
    waves.set(index, (next) => {
      if (progress === next) return;
      progress = next;
      // Merge a wave and a hover on the same neuron into one paint.
      schedule();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      refresh();
    });
    observer.observe(el);
    draw();
    reduced.addEventListener("change", refresh);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("scroll", invalidate, true);
    window.addEventListener("resize", invalidate);
    host.addEventListener("pointerenter", move);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    host.addEventListener("pointercancel", leave);
    return () => {
      unwatch();
      waves.delete(index);
      observer.disconnect();
      cancelAnimationFrame(frame);
      reduced.removeEventListener("change", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("scroll", invalidate, true);
      window.removeEventListener("resize", invalidate);
      host.removeEventListener("pointerenter", move);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      host.removeEventListener("pointercancel", leave);
    };
  }, [index, waves, quality, off]);
  return (
    <canvas
      className="arbor"
      aria-hidden
      ref={ref}
      style={{ animationDelay: -index * 2.37 + "s" }}
    />
  );
}
