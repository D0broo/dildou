import { detail, usePrefs, pixelCap } from "./preferences";
import { useEffect, useRef } from "react";
import { useApp } from "./model";

export function Drift() {
  const ref = useRef<HTMLCanvasElement>(null);
  const { quality, effects, night } = usePrefs();
  const blocked = useApp((s) => !!s.panel);
  useEffect(() => {
    if (blocked || !effects) return;
    const el = ref.current!,
      c = el.getContext("2d")!;
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0,
      h = 0,
      cols = 0,
      frame = 0,
      last = 0,
      held = false,
      mx = -500,
      my = -500,
      life = 0;
    const grains: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      u: number;
      v: number;
      s: number;
    }[] = [];
    const rings: { x: number; y: number; t: number }[] = [];
    function setup() {
      w = innerWidth;
      h = innerHeight;
      const ratio = Math.min(window.devicePixelRatio, pixelCap[quality]);
      el.width = w * ratio;
      el.height = h * ratio;
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      const step = Math.max(25, Math.sqrt((w * h) / (1740 * detail[quality])));
      cols = Math.ceil(w / step) + 2;
      grains.length = 0;
      for (let j = -1; j < h / step + 1; j++)
        for (let i = -1; i < cols - 1; i++) {
          const x = i * step + Math.sin(j * 0.32) * 10,
            y = j * step + Math.sin(i * 0.23 + j * 0.09) * 20;
          grains.push({
            x,
            y,
            vx: 0,
            vy: 0,
            u: x,
            v: y,
            s: 1 + Math.random() * 2,
          });
        }
    }
    function tick(now: number) {
      frame = 0;
      if (m.matches || document.hidden) return;
      const dt = Math.min(1.8, Math.max(0.15, (now - last) * 0.06));
      last = now;
      c.clearRect(0, 0, w, h);
      if (!held) life = Math.max(0, life - dt * 0.019);
      for (const r of rings) r.t += dt;
      while (rings.length && rings[0].t > 62) rings.shift();
      let awake = held || life > 0 || rings.length > 0;
      const damping = Math.pow(0.82, dt);
      grains.forEach((p, i) => {
        const dx = p.x - mx,
          dy = p.y - my,
          d2 = dx * dx + dy * dy;
        if (
          !rings.length &&
          d2 > 57600 &&
          Math.abs(p.u - p.x) +
            Math.abs(p.v - p.y) +
            Math.abs(p.vx) +
            Math.abs(p.vy) <
            0.01
        )
          return;
        const d = Math.sqrt(d2) || 1;
        const f = Math.max(0, 1 - d / (held ? 240 : 168)) ** 2 * life;
        const radial = held ? -8 : 6,
          spin = held ? 5 : 1;
        let fx = (f * (dx * radial - dy * spin)) / d,
          fy = (f * (dy * radial + dx * spin)) / d;
        for (const ring of rings) {
          const a = p.u - ring.x,
            b = p.v - ring.y,
            l = Math.hypot(a, b) || 1;
          const kick =
            Math.max(0, 1 - Math.abs(l - ring.t * 7) / 48) *
            (1 - ring.t / 63) *
            2.2;
          fx += (kick * a) / l;
          fy += (kick * b) / l;
        }
        p.vx = (p.vx + (fx + (p.u - p.x) * 0.054) * dt) * damping;
        p.vy = (p.vy + (fy + (p.v - p.y) * 0.054) * dt) * damping;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const intensity = Math.min(
          1,
          f * 3 + Math.hypot(p.u - p.x, p.v - p.y) * 0.036,
        );
        if (intensity < 0.012) return;
        awake = true;
        const r = p.s * (1 + intensity);
        c.globalAlpha = intensity * 0.54;
        c.strokeStyle = night ? "#56c4ff" : "#4076a6";
        c.lineWidth = 0.78;
        c.beginPath();
        if (i % cols) {
          c.moveTo(p.x, p.y);
          c.lineTo(grains[i - 1].x, grains[i - 1].y);
        }
        if (i >= cols) {
          c.moveTo(p.x, p.y);
          c.lineTo(grains[i - cols].x, grains[i - cols].y);
        }
        c.stroke();
        c.globalAlpha = intensity;
        c.fillStyle = i % 3 ? "#fbffff" : "#32608b";
        c.fillRect(p.x - r * 0.5, p.y - r * 0.5, r, r);
      });
      if (awake) frame = requestAnimationFrame(tick);
    }
    function wake(e: PointerEvent) {
      if (m.matches) return;
      if (
        (e.target as Element)?.closest?.(
          "button,a,header,input,dialog,.study,.cell,.globe,.specimen[data-hit],.sculpture[data-touching=true] canvas,summary,aside",
        )
      ) {
        if (!held) life = 0;
        return;
      }
      mx = e.clientX;
      my = e.clientY;
      life = effects / 75;
      if (e.type === "pointerdown") {
        held = true;
        rings.push({ x: mx, y: my, t: 0 });
        if (rings.length > 4) rings.shift();
      }
      if (!frame) frame = requestAnimationFrame(tick);
    }
    function end() {
      held = false;
    }
    function cancel() {
      end();
      life = 0;
      cancelAnimationFrame(frame);
      frame = 0;
      rings.length = 0;
      setup();
    }
    setup();
    window.addEventListener("resize", cancel);
    window.addEventListener("blur", cancel);
    window.addEventListener("pointermove", wake, { passive: true });
    window.addEventListener("pointerdown", wake, { passive: true });
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    m.addEventListener("change", cancel);
    return () => {
      cancelAnimationFrame(frame);
      c.clearRect(0, 0, w, h);
      window.removeEventListener("resize", cancel);
      window.removeEventListener("blur", cancel);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      m.removeEventListener("change", cancel);
    };
  }, [blocked, quality, effects, night]);
  return <canvas ref={ref} aria-hidden className="drift" />;
}
