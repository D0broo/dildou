import { quietMotion } from "./app/preferences";
const cover = document.getElementById("boot")!;
const bar = cover.querySelector<HTMLElement>(".bootStatus")!;
const count = bar.querySelector("b")!;
const label = bar.querySelector("span")!;
const uk = localStorage.getItem("language") === "uk";
const reduced = quietMotion();
document.documentElement.lang = uk ? "uk" : "ru";
bar.setAttribute(
  "aria-label",
  (label.textContent = uk ? "Завантаження" : "Загрузка"),
);
const canvas = cover.querySelector("canvas")!;
const c = canvas.getContext("2d")!;
c.scale(2, 2);
c.translate(360, 145);
const tau = 2 * Math.PI;
function point(t: number) {
  const a = t * tau,
    x = Math.sin(a),
    y = Math.cos(a);
  return {
    x: (203 * x) / (1 + 0.5 * y * y),
    y: (-194 * x * y) / (1 + 0.5 * y * y),
  };
}
const rail = Array.from({ length: 441 }, (_, i) => {
  const t = i / 440,
    p = point(t),
    q = point(t + 0.001);
  const len = Math.hypot(q.x - p.x, q.y - p.y);
  return { ...p, t, xn: (p.y - q.y) / len, yn: (q.x - p.x) / len };
});
function dot(x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.fillRect(Math.round(x - r / 2), Math.round(y - r / 2), r, r);
}
function pulse(x: number, y: number, r: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, "white");
  g.addColorStop(0.12, "#dcffff");
  g.addColorStop(0.23, "#35e6ff");
  g.addColorStop(0.52, "#17bffd80");
  g.addColorStop(1, "#069fff00");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
let seed = 31419;
const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
type Segment = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  d: number;
  side: number;
  r: number;
};
const synapses: Segment[] = [];
function fork(
  x: number,
  y: number,
  angle: number,
  depth: number,
  side: number,
  d = 0,
) {
  const n = depth === 2 ? 11 : depth === 1 ? 7 : 4;
  for (let i = 0; i < n; i++) {
    angle += (rand() - 0.5) * 0.55;
    const dx = side * 5 * Math.cos(angle),
      dy = 5 * Math.sin(angle);
    synapses.push({ x, y, dx, dy, d, side, r: depth + rand() * 1.1 });
    x += dx;
    y += dy;
    d++;
    if (depth && (i === Math.floor(n * 0.61) || i === n - 1))
      fork(x, y, angle + (rand() - 0.5) * 2.2, depth - 1, side, d);
  }
}
for (const side of [-1, 1])
  for (let j = -3; j <= 3; j++) fork(203 * side, 0, j * 0.395, 2, side);
const dust = Array.from({ length: 200 }, () => ({
  x: rand() * 660 - 330,
  y: rand() * 240 - 120,
  r: rand() * 2.8,
  t: rand(),
}));
let target = 7,
  shown = 0,
  last = performance.now(),
  frame = 0;
function draw(now: number) {
  const time = reduced ? 0 : now * 0.001;
  c.clearRect(-360, -145, 720, 290);
  for (const p of dust)
    dot(
      p.x + Math.sin(time * p.t * 3) * 11,
      p.y + Math.cos(time + p.x) * 8,
      p.r,
      p.t < 0.25 ? "#18b6f381" : "#2c79a344",
    );
  for (const s of synapses) {
    const at = s.side > 0 ? 0.25 : 0.75;
    const d = (shown / 100 - at) * 112 - s.d;
    const hit = d >= 0 && d < 7;
    c.beginPath();
    c.moveTo(s.x, s.y);
    c.lineTo(s.x + s.dx, s.y + s.dy);
    c.lineWidth = s.r;
    c.strokeStyle = hit ? "#03d4ff" : d >= 0 ? "#0286bf96" : "#54789c66";
    c.stroke();
    dot(s.x, s.y, s.r + 1, hit ? "white" : d >= 0 ? "#075189" : "#45648295");
  }
  const end = Math.round(4.4 * shown);
  for (let j = -5; j <= 5; j++) {
    c.beginPath();
    for (let i = 0; i < rail.length; i++) {
      const { x, y, t, xn, yn } = rail[i];
      const offset =
        j *
        (1.7 +
          Math.sin(t * tau * 9 + time * 4 + j * 0.3) * 1.4 +
          Math.cos(t * tau * 17 - time * 2) * 0.77);
      c.lineTo(x + xn * offset, y + yn * offset);
      if (i === end || i === 440) {
        c.lineWidth = j === 0 ? 3.5 : Math.abs(j) % 2 ? 0.95 : 1.34;
        c.strokeStyle =
          i === end
            ? j === 0
              ? "#0b678d"
              : j % 2
                ? "#02b5f5"
                : "#29b7ec9e"
            : j === 0
              ? "#476684"
              : "#658bbd77";
        c.stroke();
        c.beginPath();
        c.moveTo(x + xn * offset, y + yn * offset);
      }
      if (i % 13 === 0 && j % 2 === 0)
        dot(
          x + xn * offset,
          y + yn * offset,
          j === 0 ? 5 : 2.5,
          i <= end ? "#009cdb" : "#7293b6",
        );
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 203;
    const active = shown >= (side === 1 ? 25 : 75);
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++) {
        if (i * i + j * j > 18) continue;
        dot(
          x + 4 * i,
          j * 4,
          4,
          (i + j) % 3 === 0 ? "#184261" : active ? "#009fe3" : "#5281a0",
        );
      }
    pulse(x, 0, (active ? 37 : 22) + Math.sin(time * 7 + side) * 3);
  }
  for (let i = 0; i < 5; i++) {
    const p = point((time * 0.38 + i * 0.2) % 1);
    pulse(p.x, p.y, 11);
  }
  for (let i = 0; i < 39 && i <= end; i++) {
    const p = rail[end - i],
      off = Math.sin(i * 47 + time * 10) * i * 0.35;
    dot(
      p.x + off * p.xn,
      p.y + off * p.yn,
      7 - i * 0.15,
      i % 4 ? "#0ac4ff" : "#ddffff",
    );
  }
  const head = rail[end];
  pulse(head.x, head.y, 38);
}
function present(now: number) {
  const dt = Math.max(0, Math.min(65, now - last));
  last = now;
  shown = reduced ? target : Math.min(target, shown + dt * 0.085);
  const n = Math.floor(shown);
  if (bar.getAttribute("aria-valuenow") !== String(n)) {
    bar.setAttribute("aria-valuenow", String(n));
    count.textContent = String(n).padStart(2, "0") + "%";
  }
  draw(now);
  if (shown === 100) {
    document.getElementById("root")!.inert = false;
    cover.classList.add("done");
    setTimeout(
      () => {
        cover.remove();
        canvas.width = 0;
      },
      reduced ? 0 : 280,
    );
  } else if (!reduced) frame = requestAnimationFrame(present);
}
function progress(n: number) {
  target += n;
  if (!count.isConnected && target < 100) return;
  cancelAnimationFrame(frame);
  present(performance.now());
}
function fail() {
  cancelAnimationFrame(frame);
  if (!count.isConnected) return;
  bar.removeAttribute("role");
  label.textContent = uk ? "Помилка завантаження" : "Ошибка загрузки";
  const retry = document.createElement("button");
  retry.textContent = uk ? "Повторити" : "Повторить";
  retry.onclick = () => location.reload();
  count.replaceWith(retry);
}
present(last);
const fontRequests = Promise.allSettled([
  document.fonts.load('16px "Minecraft Rus"', "NeuroMath Пределы"),
  document.fonts.load('16px "NeuroMath UA"', "ҐґЄєІіЇї"),
]);
// font-display: swap will apply late fonts without blocking a ready scene.
const fonts = Promise.race([
  fontRequests,
  new Promise<void>((resolve) => setTimeout(resolve, 3500)),
]).then(() => progress(17));
const scene = new Promise<void>((resolve) => {
  window.addEventListener("scene-ready", () => resolve(), { once: true });
});
const app = import("./main").then(() => progress(36));
const timeout = setTimeout(fail, 20000);
Promise.all([app, fonts, scene])
  .then(() => progress(40), fail)
  .finally(() => clearTimeout(timeout));
