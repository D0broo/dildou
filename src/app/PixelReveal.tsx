import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { useQuietMotion } from "./preferences";

export function PixelReveal({
  x = 0.5,
  y = 0.38,
  compact = false,
}: {
  x?: number;
  y?: number;
  compact?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const quiet = useQuietMotion();
  useLayoutEffect(() => {
    const el = ref.current!;
    if (quiet) {
      el.hidden = true;
      return;
    }
    if (el.hidden) return;
    const c = el.getContext("2d")!;
    const w = (el.width = el.clientWidth),
      h = (el.height = el.clientHeight);
    if (!w || !h) return;
    const size = compact
      ? Math.max(9, Math.round(Math.sqrt((w * h) / 5000)))
      : Math.max(14, Math.round(w / 56));
    const state = { p: 0 };
    const colors = [
      "#eff5fc",
      "#e2edf8",
      "#fff",
      "#c6d4e8",
      "#b8cce2",
      "#f4f9ff",
    ];
    const grid: { i: number; j: number; t: number; color: string }[] = [];
    for (let i = 0; i < w; i += size) {
      for (let j = 0; j < h; j += size) {
        const d = compact
          ? i / w
          : Math.hypot(i - x * w, j - y * h) / Math.max(w, h);
        grid.push({
          i,
          j,
          t: d * 0.49 + Math.random() * 0.23,
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
    }
    const paint = () => {
      c.clearRect(0, 0, w, h);
      for (const p of grid) {
        const q = Math.max(0, Math.min(1, (state.p - p.t) * 4.1));
        if (q === 1) continue;
        const s = Math.ceil(size * (1 - q * q));
        c.fillStyle = p.color;
        c.fillRect(p.i + (size - s) * 0.5, p.j + (size - s) * 0.5, s, s);
      }
    };
    paint();
    const tw = gsap.to(state, {
      p: 1.2,
      ease: "power1.inOut",
      duration: compact ? 0.46 : 0.87,
      onUpdate: paint,
      onComplete: () => {
        el.hidden = true;
        el.width = 1;
        el.height = 1;
      },
    });
    return () => {
      tw.kill();
    };
  }, [x, y, compact, quiet]);
  return (
    <canvas
      className={"dissolve" + (compact ? " compact" : "")}
      aria-hidden
      ref={ref}
    />
  );
}
