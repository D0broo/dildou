import { usePrefs, detail, pixelCap, quietMotion } from "./preferences";
import { useEffect, useRef } from "react";
import { useApp } from "./model";

export function Atmosphere() {
  const { night, quality, effects } = usePrefs();
  const field = useRef<HTMLCanvasElement>(null);
  const white = useApp(
    (s) => s.state === "NEURAL_GRAPH" || s.state === "LESSON_OVERLAY",
  );
  useEffect(() => {
    const canvas = field.current!,
      c = canvas.getContext("2d")!;
    const terrain =
      canvas.parentElement!.querySelector<HTMLElement>(".terrain")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      w = 0,
      h = 0,
      prev = 0,
      time = 0;
    let aimX = 0,
      aimY = 0,
      x = 0,
      y = 0;
    let mx = -400,
      my = -400,
      windX = 0,
      windY = 0,
      energy = 0;
    const strength = effects / 75,
      speed = detail[quality];
    const particles = Array.from(
      {
        length: Math.round((white ? 85 : 240) * speed * (0.6 + 0.4 * strength)),
      },
      (_, i) => ({
        u: (i * 0.61803398875) % 1,
        v: (i * 0.37331) % 1,
        z: 0.24 + 0.76 * ((i * 0.73205) % 1),
        dx: 0,
        dy: 0,
        vx: 0,
        vy: 0,
        phase: i * 2.39996,
      }),
    );
    const lines = Math.round((white ? 17 : 23) * speed);
    const crestOffsets = new Float32Array(113);
    const valleys = Float32Array.from(crestOffsets, (_, i) =>
      white ? 0 : 0.148 * Math.sin((i / 112) * Math.PI),
    );
    function setStroke() {
      const flow = c.createLinearGradient(0, 0, w, 0);
      const color = night
        ? "105,194,252"
        : white
          ? "116,171,211"
          : "255,255,255";
      for (const d of [0, 0.19, 0.49, 0.76, 1]) {
        const opacity = white
          ? 0.035 + 0.19 * Math.pow(2 * d - 1, 2)
          : 0.17 + 0.39 * Math.abs(2 * d - 1);
        flow.addColorStop(
          d,
          "rgba(" + color + "," + opacity * (night ? 0.32 : 1) + ")",
        );
      }
      c.strokeStyle = flow;
    }
    function draw() {
      c.clearRect(0, 0, w, h);
      for (let i = 0; i <= 112; i++) {
        const q = i / 112;
        crestOffsets[i] = Math.sin(q * 33 + 0.38 * time) * 0.008 + valleys[i];
      }
      energy *= 0.92;
      windX *= 0.85;
      windY *= 0.85;
      for (let j = 0; j < lines; j++) {
        const depth = j / lines;
        c.lineWidth = j % 6 === 0 ? 1.36 : 0.72;
        c.beginPath();
        for (let i = 0; i <= 112; i++) {
          const q = i / 112;
          const phase = q * 8.7 + 0.48 * time + depth * 2.4;
          const crest =
            Math.sin(phase) * 0.038 +
            Math.cos(q * 21 - 0.32 * time + 0.95 * depth) * 0.022 +
            crestOffsets[i];
          const valley = white
            ? 0.17 * Math.sin(q * 5.8 + 0.34 * time + depth * 0.82)
            : 0;
          const level =
            h *
              ((white ? 0.676 : 0.46) +
                depth * (white ? 0.22 : 0.21) +
                valley +
                crest) +
            y * 19 * depth +
            x * (q - 0.5) * 23;
          const px = q * w;
          const dx = px - mx,
            dy = level - my;
          const squared = dx * dx + dy * dy;
          if (energy < 0.0001 || squared >= 210 * 210) {
            c.lineTo(px, level);
            continue;
          }
          const distance = Math.sqrt(squared);
          const wave = (1 - distance / 210) ** 2 * energy * strength;
          c.lineTo(
            px,
            level + wave * (19 * Math.sin(distance * 0.048 - time * 4) + windY),
          );
        }
        c.stroke();
      }
      for (const [i, p] of particles.entries()) {
        const drift = (white ? 8 : 24) * p.z * time;
        const u =
          ((p.u * (w + 120) +
            drift +
            Math.sin(p.phase + time * 0.49) * 21 +
            x * 23 * p.z +
            w +
            120) %
            (w + 120)) -
          60;
        const v =
          ((p.v * (h + 110) +
            time * (white ? 9 : 40) * p.z +
            Math.cos(time * 0.74 + p.phase) * 13 +
            y * 25 * p.z +
            h +
            110) %
            (h + 110)) -
          55;
        const dx = u + p.dx - mx,
          dy = v + p.dy - my,
          d = Math.hypot(dx, dy) || 1;
        const impulse = Math.max(0, 1 - d / 175) ** 2 * energy * strength * p.z;
        p.vx =
          (p.vx -
            p.dx * 0.033 +
            impulse * ((dx / d) * 8 + windX * 0.19 - (dy / d) * 3)) *
          0.84;
        p.vy =
          (p.vy -
            p.dy * 0.033 +
            impulse * ((dy / d) * 8 + windY * 0.19 + (dx / d) * 3)) *
          0.84;
        p.dx += p.vx;
        p.dy += p.vy;
        const px = u + p.dx,
          py = v + p.dy;
        const size = (white ? 3.8 : 5.2) * p.z * p.z + 0.8;
        c.globalAlpha =
          (0.53 + 0.32 * Math.sin(time * 1.22 + p.phase)) *
          p.z *
          (white ? 0.49 : 0.96);
        c.fillStyle = night
          ? i % 4
            ? "#c5eaff"
            : "#62fbfa"
          : white
            ? i % 5
              ? "#789fc8"
              : "#0bb5fd"
            : i % 12
              ? "#ffffff"
              : "#6180a3";
        c.fillRect(px, py, size, size);
        if (!white && i % 11 === 0) {
          c.fillRect(px - size, py + size * 0.4, size * 3, 1);
          c.fillRect(px + size * 0.4, py - size, 1, size * 3);
        }
      }
      c.globalAlpha = 1;
    }
    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      if (now - prev < (white ? 46 : 33) / Math.sqrt(speed)) return;
      time += Math.min(0.08, (now - prev) / 1000) * (0.45 + 0.55 * strength);
      prev = now;
      if (Math.abs(aimX - x) + Math.abs(aimY - y) > 0.001) {
        x += (aimX - x) * 0.075;
        y += (aimY - y) * 0.075;
        terrain.style.translate = `${(-x * 17).toFixed(2)}px ${(-y * 10).toFixed(2)}px`;
      }
      draw();
    }
    function move(e: PointerEvent) {
      if (reduce.matches || !effects || useApp.getState().panel) return;
      if (mx >= 0) {
        windX = Math.max(-40, Math.min(40, windX + e.clientX - mx));
        windY = Math.max(-40, Math.min(40, windY + e.clientY - my));
      }
      mx = e.clientX;
      my = e.clientY;
      energy = 1;
      aimX = ((mx / w) * 2 - 1) * strength;
      aimY = ((my / h) * 2 - 1) * strength;
    }
    function syncAnimation() {
      cancelAnimationFrame(frame);
      if (!quietMotion() && !document.hidden && !useApp.getState().panel)
        frame = requestAnimationFrame(tick);
    }
    function reset() {
      w = innerWidth;
      h = innerHeight;
      const dpr = Math.min(devicePixelRatio, pixelCap[quality]);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!quietMotion()) {
        setStroke();
        draw();
      }
      terrain.style.translate = "0px 0px";
      syncAnimation();
    }
    reset();
    const unsubscribe = useApp.subscribe((s, old) => {
      if (s.panel !== old.panel) syncAnimation();
    });
    window.addEventListener("resize", reset);
    window.addEventListener("pointermove", move);
    document.addEventListener("visibilitychange", syncAnimation);
    reduce.addEventListener("change", reset);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", reset);
      window.removeEventListener("pointermove", move);
      unsubscribe();
      document.removeEventListener("visibilitychange", syncAnimation);
      reduce.removeEventListener("change", reset);
    };
  }, [white, night, quality, effects]);
  return (
    <div className="climate" data-white={white} aria-hidden>
      <div className="terrain" />
      <div className="veil" />
      <canvas className="air" ref={field} />
    </div>
  );
}
