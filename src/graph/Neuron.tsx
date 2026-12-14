import { tone } from "../app/sound";
import { usePrefs, pixelCap } from "../app/preferences";
import { useLayoutEffect, useRef } from "react";
import { neuronSurface } from "./surface";
import { anatomy, axonY, type Branch, type Voxel } from "./voxels";
export function Neuron({
  index,
  paused = false,
  part = -1,
  onPick,
}: {
  index: number;
  paused?: boolean;
  part?: number;
  onPick?: (part: number, origin: [number, number]) => void;
}) {
  const quality = usePrefs((s) => s.quality),
    off = usePrefs((s) => !s.effects);
  const ref = useRef<HTMLCanvasElement>(null);
  const wake = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    wake.current?.();
  }, [part, paused]);
  const visual = useRef({ paused, part, onPick });
  visual.current = { paused, part, onPick };
  useLayoutEffect(() => {
    const el = ref.current!,
      host = el.parentElement!;
    const w = 1170,
      h = 428;
    const branches: Branch[] = [];
    const cubes = anatomy(index, true, branches);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const { c, paint, restore, aura } = neuronSurface(
      el,
      cubes,
      w,
      h,
      Math.min(pixelCap[quality], devicePixelRatio * 1.5),
    );
    const buckets: Voxel[][] = [];
    const spatial = new Map<number, Voxel[]>();
    const trail = new Map<Voxel, number>();
    const key = (x: number, y: number) =>
      Math.floor(y / 48) * 64 + Math.floor(x / 48);
    for (const v of cubes) {
      const cell = key(v.x, v.y);
      if (!spatial.has(cell)) spatial.set(cell, []);
      spatial.get(cell)!.push(v);
      if (v.part !== 3 && (v.part !== 2 || Math.abs(v.y - axonY(v.x)) >= 6))
        continue;
      const bin =
        v.part === 3
          ? 100 + Math.floor(v.phase / 10)
          : Math.floor(v.phase * 64);
      (buckets[bin] ??= []).push(v);
    }
    let prevX = -200,
      prevY = -200,
      mx = -200,
      my = -200,
      hover = false,
      over = -1,
      dirty = true,
      visible = false,
      frame = 0,
      last = 0,
      age = 0,
      painted = part;
    const cx = 248,
      cy = 214;
    function target(e: PointerEvent | MouseEvent) {
      const b = el.getBoundingClientRect();
      if (b.height > b.width) {
        mx = ((e.clientY - b.top) * w) / b.height;
        my = h - ((e.clientX - b.left) * h) / b.width;
      } else {
        mx = ((e.clientX - b.left) * w) / b.width;
        my = ((e.clientY - b.top) * h) / b.height;
      }
    }

    function nearby(x: number, y: number, visit: (v: Voxel) => void) {
      const cell = key(x, y);
      for (let row = -64; row <= 64; row += 64)
        for (let col = -1; col <= 1; col++) {
          const batch = spatial.get(cell + row + col);
          if (batch) for (const v of batch) visit(v);
        }
    }
    function closest() {
      let distance = 900,
        found = -1;
      nearby(mx, my, (v) => {
        const d = (mx - v.x) ** 2 + (my - v.y) ** 2;
        if (d < distance) {
          distance = d;
          found = v.part;
        }
      });
      return found;
    }
    function pick(e: MouseEvent) {
      target(e);
      const which = closest();
      if (which >= 0) tone("step", which);
      if (which >= 0) visual.current.onPick?.(which, [mx / w, my / h]);
    }
    function move(e: PointerEvent) {
      target(e);
      if (!hover) {
        prevX = mx;
        prevY = my;
      }
      hover = true;
      dirty = true;
      const next = closest();
      if (next >= 0 && next !== over) tone("hover", next);
      if (next !== over || !host.style.cursor) {
        host.style.cursor = next < 0 ? "default" : "pointer";
        host.toggleAttribute("data-hit", next >= 0);
      }
      over = next;
      resume();
    }
    function leave() {
      hover = false;
      over = -1;
      dirty = true;
      host.removeAttribute("data-hit");
      resume();
    }
    function highlight(dt: number) {
      for (const [v, value] of trail) {
        if (value <= dt || off || reduced.matches) trail.delete(v);
        else trail.set(v, value - dt);
      }
      if (hover && over >= 0) {
        const dx = mx - prevX,
          dy = my - prevY;
        const steps =
          off || reduced.matches
            ? 1
            : Math.max(1, Math.ceil(Math.hypot(dx, dy) / 15));
        for (let j = 1; j <= steps; j++) {
          const x = prevX + (dx * j) / steps,
            y = prevY + (dy * j) / steps;
          nearby(x, y, (v) => {
            const level = 1 - ((v.x - x) ** 2 + (v.y - y) ** 2) / 1296;
            if (level > (trail.get(v) ?? 0)) trail.set(v, level);
          });
        }
      }
      for (const [v, lift] of trail) {
        c.globalAlpha = Math.min(1, lift * 1.14);
        paint(c, v, lift > 0.78 || v.shade > 12 ? 17 : 16);
      }
      c.globalAlpha = 1;
    }
    function draw(dt: number) {
      if (visual.current.part !== painted) {
        trail.clear();
        hover = false;
        over = -1;
        painted = visual.current.part;
      }
      const travel = (((age + index * 167) % 4330) - 470) * 0.298 + 248;
      const wave = (travel - 934) * 0.72;
      const pulse = travel / w;
      const band = 0.016;
      restore();
      if (!(off || reduced.matches)) {
        if (over < 0) {
          for (
            let i = Math.max(0, Math.floor((pulse - band) * 64));
            i <= (pulse + band) * 64;
            i++
          ) {
            const batch = buckets[i];
            if (!batch) continue;
            for (const v of batch) {
              const distance = Math.abs(pulse - v.phase);
              if (distance < band) paint(c, v, 17);
            }
          }
        }
        if (wave >= -4) {
          for (
            let i = Math.max(0, Math.floor((wave - 33) / 10));
            i <= (wave + 4) / 10;
            i++
          ) {
            const batch = buckets[i + 100];
            if (!batch) continue;
            for (const v of batch) {
              const d = wave - v.phase;
              if (d >= -4 && d < 33) paint(c, v, d < 11 ? 17 : 16);
            }
          }
        }
      }
      if (hover || trail.size) highlight(dt / 185);
      prevX = mx;
      prevY = my;
      const r = 40 * (1 + 0.1 * Math.sin(age * 0.003 + index));
      aura(cx, cy, r * 1.9, 0.7);
      aura(cx, cy, r, 1);
      if (!(off || reduced.matches)) {
        if (over < 0 && travel >= 248 && travel < 934)
          aura(travel, axonY(travel), 29, 1);
        if (wave >= 0) {
          if (wave < 42) aura(934, axonY(934), 35 + wave * 0.4, 1 - wave / 42);
          for (const path of branches) {
            const end = path[path.length - 1];
            if (wave < path[0].d || wave > end.d + 36) continue;
            if (wave >= end.d) {
              aura(end.x, end.y, 13, (1 - (wave - end.d) / 36) * 0.9);
              continue;
            }
            const k = path.findIndex((p) => p.d > wave);
            const a = path[k - 1],
              b = path[k],
              t = (wave - a.d) / (b.d - a.d);
            aura(
              a.x + (b.x - a.x) * t,
              a.y + (b.y - a.y) * t,
              path.length > 30 ? 17 : 11,
              0.92,
            );
          }
        }
      }
    }

    function tick(now: number) {
      frame = 0;
      const dt = now - last;
      if ((dirty && dt >= 8) || dt >= 30) {
        age += Math.min(dt, 100);
        last = now;
        draw(dt);
        dirty = false;
      }
      resume();
    }
    function resume() {
      if (
        !frame &&
        visible &&
        !document.hidden &&
        !visual.current.paused &&
        (dirty || !(off || reduced.matches))
      )
        frame = requestAnimationFrame(tick);
    }
    function refresh() {
      dirty = true;
      resume();
    }
    wake.current = refresh;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) refresh();
    });
    observer.observe(el);
    draw(0);
    reduced.addEventListener("change", refresh);
    document.addEventListener("visibilitychange", refresh);
    host.addEventListener("click", pick);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      reduced.removeEventListener("change", refresh);
      document.removeEventListener("visibilitychange", refresh);
      host.removeEventListener("click", pick);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      wake.current = null;
    };
  }, [index, quality, off]);
  return <canvas className="anatomy" aria-hidden ref={ref} />;
}
