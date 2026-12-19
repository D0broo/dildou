import { usePrefs } from "../app/preferences";
import gsap from "gsap";
import { clamp, layer, smooth } from "../app/motion";
import { outline, veins } from "../brain/Puzzle";

function chip(index: number) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 320;
  const c = tile.getContext("2d")!;
  c.translate(10, 2);
  const shape = new Path2D(outline(index));
  const dark = index === 1 || index === 5;
  const g = c.createLinearGradient(45, 30, 191, 255);
  g.addColorStop(0, dark ? "#558ed2" : "#fff");
  g.addColorStop(0.57, dark ? "#284876" : "#dae9f7");
  g.addColorStop(1, dark ? "#11253f" : "#8aa7c3");
  for (let i = 14; i > 0; i -= 2) {
    c.save();
    c.translate(0, i);
    c.fillStyle = i > 8 ? "#335074" : "#80a3c9";
    c.fill(shape);
    c.restore();
  }
  c.fillStyle = g;
  c.fill(shape);
  c.strokeStyle = "#fbffff";
  c.lineWidth = 3;
  c.stroke(shape);
  c.clip(shape);
  for (const { line, node } of veins(index)) {
    c.strokeStyle = dark ? "#69ddff9e" : "#5186b657";
    c.lineWidth = 1.8;
    c.stroke(new Path2D(line));
    const [x, y] = node.split(" ").map(Number);
    c.fillStyle = "#eaffff";
    c.fillRect(x - 4, y - 4, 8, 8);
  }
  return tile;
}

function cloud(color: string) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 256;
  const c = tile.getContext("2d")!;
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, color);
  g.addColorStop(1, "#f2faff00");
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
  return tile;
}
let textures: HTMLCanvasElement[] | undefined;
let clouds: HTMLCanvasElement[] | undefined;

export function chapterFlight(
  root: HTMLElement,
  direction: -1 | 1,
  change: () => void,
  finish: () => void,
) {
  const { canvas, c, w, h } = layer("chapterFlight", true);
  if (direction === 1) {
    c.translate(w, 0);
    c.scale(-1, 1);
  }
  const tiles = (textures ??= Array.from({ length: 7 }, (_, i) => chip(i)));
  const fog = (clouds ??= [cloud("#bddaf5bf"), cloud("#ffffffbd")]);
  const clock = { t: 0 };
  const cols = w < 700 ? 4 : 7,
    rows = w < 700 ? 8 : 6;
  const pieces = Array.from({ length: cols * rows }, (_, i) => {
    const row = i % rows;
    const col = Math.floor(i / rows);
    const seed = Math.sin(791 * i + 11);
    const size = Math.min(
      248,
      Math.min(w / cols, h / rows) * (1.09 + 0.52 * seed),
    );
    const wait = (col / cols) * 0.36 + 0.057 * Math.sin(row + col * 0.8);
    const fragments = Array.from({ length: 64 }, (_, i) => ({
      a: i % 8,
      b: Math.floor(i / 8),
      offset: 0.37 * Math.sin(i * 32 + col) - 0.18,
      drift: size * 0.91 * Math.sin(18 * i + seed),
    }));
    return { row, wait, seed, size, fragments, tex: tiles[(i + row * 3) % 7] };
  }).sort((a, b) => a.size - b.size);
  function draw() {
    const t = clock.t;
    c.clearRect(0, 0, w, h);
    const center = w * (1.6 - 2.34 * t);
    const mist = smooth(0, 0.23, t) * (1 - smooth(0.55, 1, t));
    c.globalAlpha = mist * 0.56;
    c.fillStyle = usePrefs.getState().night ? "#0b1c37" : "#eff7ff";
    c.fillRect(0, 0, w, h);
    for (let k = 0; k < 12; k++) {
      const x = center + w * 0.4 * Math.sin(k * 19 + t * 1.6);
      const y = h * (0.5 + 0.49 * Math.sin(k * 23 + t));
      const radius = (0.28 + 0.09 * Math.sin(k)) * Math.max(w, h);
      if (x + radius < 0 || x - radius > w) continue;
      c.drawImage(
        fog[k % 3 ? 1 : 0],
        x - radius,
        y - radius,
        radius * 2,
        radius * 2,
      );
    }
    for (const { row, wait, seed, size, fragments, tex } of pieces) {
      const u = clamp((t - wait) / 0.675);
      if (u <= 0 || u >= 1) continue;
      const dissolve = smooth(0.47 + seed * 0.095, 0.98, u);
      const x = w * (1.12 - 1.3 * u) + size * 0.25 * seed;
      const y =
        (h * (row + 0.5)) / rows +
        size * (0.32 * seed + 0.28 * Math.sin(6 * u + row));
      if (dissolve >= 1 || x > w + size || x < -size) continue;
      c.save();
      c.translate(x, y);
      c.rotate(seed * (u * 2.2 - 0.4) + 0.13 * row);
      c.scale(0.81 + 0.18 * Math.cos(8 * u + row), 1);
      c.globalAlpha =
        smooth(0, 0.12, u) * (1 - dissolve) * (0.86 + seed * 0.12);
      if (dissolve < 0.04) c.drawImage(tex, -size / 2, -size / 2, size, size);
      else {
        const n = 8;
        for (const { a, b, offset, drift } of fragments) {
          const d = clamp(dissolve * 1.54 + offset);
          if (d >= 1) continue;
          const s = (size / n) * (1 - d * 0.9);
          const px = (a / n - 0.5) * size + d * size * 1.46;
          const py = (b / n - 0.5) * size + d * drift;
          c.drawImage(tex, a * 40, b * 40, 40, 40, px, py, s + 0.5, s + 0.5);
        }
      }
      c.restore();
    }
    c.globalAlpha = 1;
  }
  const old = root.querySelector<HTMLElement>(".reader");
  const seq = gsap
    .timeline({
      onComplete: () => {
        canvas.remove();
        finish();
      },
    })
    .to(clock, { t: 1, duration: 1.42, ease: "none", onUpdate: draw }, 0)
    .call(change, [], 0.56);
  if (old)
    seq.to(
      old,
      { opacity: 0, x: 66 * direction, duration: 0.35, ease: "power2.in" },
      0.17,
    );
  return () => {
    seq.revert();
    canvas.remove();
  };
}
