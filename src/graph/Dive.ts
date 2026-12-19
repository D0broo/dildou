import { usePrefs } from "../app/preferences";
import gsap from "gsap";
import { cameraPass, layer, smooth } from "../app/motion";
import { mapCell, spriteSheet } from "./voxels";

function spritePixel(color: string) {
  const el = document.createElement("canvas");
  el.width = el.height = 4;
  const pen = el.getContext("2d")!;
  pen.fillStyle = color;
  pen.fillRect(0, 0, 4, 4);
  return el;
}
function glow() {
  const el = document.createElement("canvas");
  el.width = el.height = 256;
  const c = el.getContext("2d")!;
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "white");
  g.addColorStop(0.16, "#ddffff");
  g.addColorStop(0.4, "#51ddffee");
  g.addColorStop(1, "#008aff00");
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
  return el;
}
export function diveIn(
  start: DOMRect,
  index: number,
  sky: HTMLElement,
  sheet: HTMLElement,
) {
  const { canvas, c, w, h } = layer("neuronDive", true);
  const cx = start.left + start.width / 2,
    cy = start.top + start.height / 2;
  const cells = mapCell(index),
    sprite = spriteSheet();
  const particles = cells.map((p) => ({
    ...p,
    x: p.x - 202,
    y: p.y - 202,
    radius: Math.hypot(p.x - 202, p.y - 202),
  }));
  const core = glow();
  const whitePixel = spritePixel("#e5fcff"),
    bluePixel = spritePixel("#22b8f6");
  const rays = Array.from({ length: 126 }, (_, j) => ({
    angle: j * 2.399,
    distance: 17 + 34 * (1 + Math.sin(15 * j)),
    width: (j % 4) * 0.27,
    pixel: j % 3 ? whitePixel : bluePixel,
  }));
  const clock = { t: 0 };
  const lens = cameraPass(c, w, h);
  const { night, effects } = usePrefs.getState(),
    power = effects / 75;
  function draw() {
    const t = clock.t;
    c.clearRect(0, 0, w, h);
    const arrive = smooth(0.03, 0.64, t);
    const x = cx + (w / 2 - cx) * arrive,
      y = cy + (h * 0.51 - cy) * arrive;
    lens(x, y, t);
    const zoom = 1 + 2 * smooth(0, 0.48, t) + (9 + 9 * power) * t ** 4;
    const scale = (start.width / 404) * zoom;
    const fade = 1 - smooth(0.66, 0.94, t);
    c.save();
    c.translate(x, y);
    c.rotate(t * t * 0.33 * power);
    c.globalAlpha = smooth(0, 0.1, t) * fade;
    if (fade > 0) {
      const camera = 500 - 459 * smooth(0.15, 0.84, t);
      const expansion = smooth(0.47, 0.82, t) * 55,
        front = 148 * smooth(0.05, 0.52, t);
      for (const p of particles) {
        const z = camera - p.z;
        if (z < 6) continue;
        const k = (scale * camera) / z;
        const spread = 1 + expansion / (p.radius + 3);
        const px = k * p.x * spread,
          py = k * p.y * spread;
        const size = k * p.s * 1.28;
        if (Math.abs(px) > w * 0.8 + size || Math.abs(py) > h * 0.85 + size)
          continue;
        const signal = Math.abs(p.radius - front);
        const shade = signal < 7 ? 17 : p.shade;
        c.drawImage(
          sprite,
          shade * 32,
          0,
          32,
          32,
          px - size / 2,
          py - size / 2,
          size,
          size,
        );
      }
      const r = Math.max(1, scale * (27 + 18 * arrive));
      c.drawImage(core, -r, -r, r * 2, r * 2);
      for (const ray of rays) {
        const dist = ray.distance * scale;
        const size = 1 + ray.width * zoom;
        c.save();
        c.rotate(ray.angle);
        c.drawImage(ray.pixel, dist, 0, size * (1 + 5 * t * t), size);
        c.restore();
      }
    }
    c.restore();
    c.globalAlpha = smooth(0.55, 0.74, t) * (1 - smooth(0.75, 1, t));
    if (c.globalAlpha > 0) {
      c.fillStyle = night ? "#08182d" : "#f7fdff";
      c.fillRect(0, 0, w, h);
    }
    c.globalAlpha = 1;
  }
  const seq = gsap
    .timeline({ onComplete: () => canvas.remove() })
    .fromTo(
      sky,
      {
        opacity: 1,
        scale: 1,
        transformOrigin:
          cx + "px " + (cy - sky.getBoundingClientRect().top) + "px",
      },
      { scale: 1.47, opacity: 0, duration: 0.39, ease: "power1.in" },
      0,
    )
    .fromTo(
      sheet,
      { opacity: 0, scale: 0.92, rotation: -1.4 * power },
      {
        opacity: 1,
        scale: 1,
        rotation: 0,
        duration: 0.41,
        ease: "power3.out",
        clearProps: "opacity,transform",
      },
      0.71,
    )
    .to(clock, { t: 1, duration: 1.12, ease: "none", onUpdate: draw }, 0);
  return () => {
    seq.revert();
    canvas.remove();
  };
}
