import gsap from "gsap";
import { clamp, layer, smooth } from "../app/motion";
import { axonY } from "../graph/voxels";

type Point = [number, number];
const anchors: Point[] = [
  [0.098, 0.42],
  [248 / 1170, 0.5],
  [0.545, axonY(0.545 * 1170) / 428],
  [0.845, axonY(934) / 428],
];

function pose(b: DOMRect) {
  return {
    x: b.left + b.width / 2,
    y: b.top + b.height / 2,
    length: Math.max(b.width, b.height),
    angle: b.width > b.height ? 0 : Math.PI / 2,
  };
}
function flare(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
) {
  const g = c.createRadialGradient(x, y, 0, x, y, size);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.09, "#e8ffff");
  g.addColorStop(0.22, "#2de3ff");
  g.addColorStop(0.56, "#0aaefa69");
  g.addColorStop(1, "#1b94ff00");
  c.fillStyle = g;
  c.fillRect(x - size, y - size, size * 2, size * 2);
}
function conduct(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  tx: number,
  ty: number,
  t: number,
) {
  for (let i = -2; i <= 2; i++) {
    const step = clamp(t - Math.abs(i) * 0.063);
    const bend = i * 24;
    const sample = (u: number): Point => {
      const a = 1 - u;
      return [
        x * a ** 3 +
          3 * u * a * a * (x + (tx - x) * 0.52 + bend) +
          3 * u * u * a * (tx - 71 + bend) +
          tx * u ** 3,
        y * a ** 3 +
          3 * u * a * a * (y - bend) +
          3 * u * u * a * (ty + bend) +
          ty * u ** 3,
      ];
    };
    c.beginPath();
    for (let k = 0; k <= 32; k++) {
      const u = clamp(step - 0.5 + k / 64);
      c.lineTo(...sample(u));
    }
    c.strokeStyle = i === 0 ? "#008ecf" : "#1e96dc7d";
    c.lineWidth = i === 0 ? 2 : 0.85;
    c.stroke();
    const [px, py] = sample(step);
    flare(c, px, py, i === 0 ? 22 : 10);
    for (let k = 0; k < 13; k++) {
      const [sx, sy] = sample(clamp(step - k * 0.018));
      const r = 4 - k * 0.235;
      c.fillStyle = k % 3 === 0 ? "#084e99" : "#00ccff";
      c.fillRect(
        sx + Math.sin(39 * k + i) * k,
        sy + Math.cos(k * 27 + i) * k,
        r,
        r,
      );
    }
  }
}
export type Launch = { before: DOMRect; origin?: Point };
export function openPart(root: HTMLElement, part: number, start: Launch) {
  const source = root.querySelector<HTMLCanvasElement>(".anatomy")!;
  const pin = root.querySelector<HTMLElement>(".pin" + part)!;
  const title = root.querySelector<HTMLElement>("#part" + part)!;
  const before = pose(start.before),
    after = pose(source.getBoundingClientRect());
  const from = start.origin ?? anchors[part];
  const destination = (
    title.querySelector("small") ?? title
  ).getBoundingClientRect();
  const tx = destination.left + 4,
    ty = destination.top + 7;
  const tab = pose(pin.getBoundingClientRect());
  const opening =
    (before.length > 0 && before.angle !== after.angle) ||
    (before.length > 0 && !after.length);
  const { canvas, c, w, h } = layer("lessonImpulse", true);
  const phase = { t: 0 };
  const duration = opening ? 1.05 : 0.69;
  const arrival = opening ? 0.5 : 0.26;
  const end = after.length ? after : { ...tab, length: 6, angle: before.angle };
  const draw = () => {
    c.clearRect(0, 0, w, h);
    const t = phase.t;
    const move = smooth(0.1, 0.67, t);
    const mix = (a: number, b: number) => a + (b - a) * move;
    const x = mix(before.x, end.x),
      y = mix(before.y, end.y);
    const length = mix(before.length, end.length);
    const angle = mix(before.angle, end.angle);
    let sx = tab.x,
      sy = tab.y;
    if (before.length) {
      const scale = length / 1170;
      const u = (from[0] - 0.5) * 1170,
        v = (from[1] - 0.5) * 428;
      sx = x + (u * Math.cos(angle) - v * Math.sin(angle)) * scale;
      sy = y + (v * Math.cos(angle) + u * Math.sin(angle)) * scale;
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.scale(scale, scale);
      if (!after.length) c.globalAlpha = 1 - smooth(0.38, 0.62, t);
      c.drawImage(source, -585, -214, 1170, 428);
      if (t < 0.62) {
        c.globalCompositeOperation = "source-atop";
        const radius = 12 + smooth(0, 0.62, t) * 500;
        const wave = c.createRadialGradient(
          u,
          v,
          Math.max(0, radius - 135),
          u,
          v,
          radius,
        );
        wave.addColorStop(0, "#03b6ff00");
        wave.addColorStop(0.64, "#12c5ffdf");
        wave.addColorStop(0.86, "#efffffef");
        wave.addColorStop(1, "#ffffff00");
        c.fillStyle = wave;
        c.globalAlpha *= 1 - smooth(0.21, 0.62, t);
        c.fillRect(-585, -214, 1170, 428);
      }
      c.restore();
    }
    c.save();
    c.globalAlpha = 1 - smooth(0.48, 0.85, t);
    flare(c, sx, sy, 42 + Math.sin(Math.PI * t) * 26);
    for (let j = 0; j < 42; j++) {
      const a = 2.4 * j;
      const radius =
        (22 + 2 * (j % 16)) * Math.sin(Math.PI * t * 0.92) + t * 38;
      const k = (j % 4) + 2;
      c.fillStyle = j % 2 ? "#15bdff" : "#196daf";
      c.fillRect(sx + Math.cos(a) * radius, sy + Math.sin(a) * radius, k, k);
    }
    c.restore();
    const stream = opening ? (t - 0.23) / 0.49 : (t - 0.02) / 0.62;
    if (stream > 0) {
      c.save();
      c.globalAlpha = 1 - smooth(0.74, 1, t);
      conduct(c, sx, sy, tx, ty, stream);
      c.restore();
    }
  };
  const timeline = gsap.timeline({
    onComplete: () => {
      source.style.removeProperty("opacity");
      canvas.remove();
    },
  });
  source.style.opacity = "0";
  draw();
  timeline
    .to(phase, { t: 1, duration, ease: "none", onUpdate: draw }, 0)
    .from(
      root.querySelector(".study"),
      { opacity: 0, duration: 0.24, clearProps: "opacity" },
      arrival - 0.085,
    )
    .from(
      [
        title,
        ...Array.from(title.parentElement!.children).slice(1),
        root.querySelector(".advance"),
      ],
      {
        opacity: 0,
        y: 19,
        duration: 0.38,
        ease: "power3.out",
        stagger: { amount: 0.17 },
        clearProps: "opacity,transform",
      },
      arrival,
    );
  if (opening) {
    timeline.from(
      root.querySelectorAll(".pin,.expandBio"),
      {
        opacity: 0,
        y: 10,
        duration: 0.26,
        stagger: 0.042,
        clearProps: "opacity,transform",
      },
      0.31,
    );
  }
  return () => {
    timeline.revert();
    source.style.removeProperty("opacity");
    canvas.remove();
  };
}
