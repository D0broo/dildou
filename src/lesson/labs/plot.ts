export type Point = [number, number];
export type Bounds = [number, number, number, number];
export const blue = "#1169a7",
  teal = "#007f79",
  amber = "#cf6216",
  violet = "#8052a3",
  ink = "#264a67",
  ice = "#89abc1";
export const O: Point = [0, 0];
export const tau = 2 * Math.PI;
export const tex = String.raw;
export const fmt = (x: number, d = 3) => String(Number(x.toFixed(d)));
export const sign = (x: number) => (Number(fmt(x)) < 0 ? fmt(x) : "+" + fmt(x));
export const clamp = (x: number, a: number, b: number) =>
  Math.max(a, Math.min(b, x));
export const scale = (a: Point, k: number): Point => [a[0] * k, a[1] * k];
export const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]];
export const point = (x: number, y: number): Point => [x, y];
export const symmetric = (r: number): Bounds => [-r, r, -r, r];
export const deg = Math.PI / 180;
export const vec = (x: number, y: number) => `(${fmt(x)},\\,${fmt(y)})`;
export type Field = [
  symbol: string,
  label: string,
  min: number,
  max: number,
  step: number,
  initial: number,
];
export type Lab = {
  fields: Field[];
  presets: [string, ...number[]][];
  space?: boolean;
  camera?: Camera;
  build: (v: number[]) => Scene;
};
export type Scene = {
  bounds: Bounds;
  equal?: boolean;
  axes?: false | [string, string];
  formula: string[];
  legend: [string, string][];
  label: string;
  result: string;
  note: string;
  draw: (g: Plot) => void;
  drag?: (x: number, y: number, origin?: Point) => number[];
};
export type Camera = { zoom: number; yaw: number; pitch: number };
export const home: Camera = { zoom: 1, yaw: 0.91, pitch: 0.46 };
export const field = (
  symbol: string,
  label: string,
  initial: number,
  min = -4,
  max = 4,
  step = 0.1,
): Field => [symbol, label, min, max, step, initial];
export function valueOf(f: Field, x: number) {
  const [, , min, max, step] = f;
  return Number(
    clamp(min + Math.round((x - min) / step) * step, min, max).toFixed(7),
  );
}
function spacing(amount: number) {
  const unit = 10 ** Math.floor(Math.log10(amount));
  return [1, 2, 5, 10].find((n) => n * unit >= amount)! * unit;
}
type Tag = { x: number; y: number; text: string; color: string };
export class Plot {
  xmin: number;
  xmax: number;
  ymin: number;
  ymax: number;
  sx: number;
  sy: number;
  private tags: Tag[] = [];
  private markers: Point[] = [];
  constructor(
    public ctx: CanvasRenderingContext2D,
    public w: number,
    public h: number,
    public camera: Camera,
    public t: (s: string) => string,
    scene: Scene,
  ) {
    const [l, r, b, a] = scene.bounds;
    let rx = (r - l) / 2 / camera.zoom,
      ry = (a - b) / 2 / camera.zoom;
    if (scene.equal) {
      const unit = Math.max(rx / w, ry / h);
      rx = unit * w;
      ry = unit * h;
    }
    this.xmin = (l + r) / 2 - rx;
    this.xmax = this.xmin + 2 * rx;
    this.ymin = (a + b) / 2 - ry;
    this.ymax = this.ymin + 2 * ry;
    this.sx = w / (2 * rx);
    this.sy = h / (2 * ry);
    ctx.clearRect(0, 0, w, h);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    if (scene.axes !== false) this.grid(scene.axes ?? ["x", "y"]);
  }
  xy([x, y]: Point): Point {
    return [(x - this.xmin) * this.sx, (this.ymax - y) * this.sy];
  }
  world(x: number, y: number): Point {
    return [this.xmin + x / this.sx, this.ymax - y / this.sy];
  }
  grid([xn, yn]: [string, string]) {
    const c = this.ctx;
    const dx = spacing((this.w < 480 ? 46 : 64) / this.sx),
      dy = spacing((this.h < 340 ? 36 : 50) / this.sy);
    const [zx, zy] = this.xy(O);
    const ax = clamp(zx, 8, this.w - 8),
      ay = clamp(zy, 8, this.h - 8);
    c.font = '11px "Minecraft Rus",monospace';
    c.fillStyle = "#4d7087";
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (
      let j = Math.ceil(this.xmin / dx);
      j <= Math.floor(this.xmax / dx);
      j++
    ) {
      const x = j * dx,
        px = this.xy([x, 0])[0];
      this.line(
        [x, this.ymin],
        [x, this.ymax],
        j ? "#7d9fb545" : "#52738e",
        j ? 1 : 1.5,
      );
      if (px > 16 && px < this.w - 32 && Math.abs(px - ax) > 16)
        c.fillText(fmt(x, 5), px, ay > this.h - 28 ? ay - 13 : ay + 14);
    }
    for (
      let j = Math.ceil(this.ymin / dy);
      j <= Math.floor(this.ymax / dy);
      j++
    ) {
      const y = j * dy,
        py = this.xy([0, y])[1];
      this.line(
        [this.xmin, y],
        [this.xmax, y],
        j ? "#7d9fb545" : "#52738e",
        j ? 1 : 1.5,
      );
      if (py > 25 && py < this.h - 10 && Math.abs(py - ay) > 16) {
        c.textAlign = ax < 52 ? "left" : "right";
        c.fillText(fmt(y, 5), ax + (ax < 52 ? 8 : -8), py);
      }
    }
    c.textAlign = "center";
    c.font = "italic 17px KaTeX_Math, serif";
    c.fillStyle = ink;
    c.fillText(xn, this.w - 14, ay < 27 ? ay + 15 : ay - 14);
    c.fillText(yn, ax > this.w - 25 ? ax - 14 : ax + 14, 15);
  }
  path(points: Point[], color: string, width = 2, dash = false, fill?: string) {
    const c = this.ctx;
    c.beginPath();
    let valid = false;
    for (const q of points) {
      const [x, y] = this.xy(q);
      if (!Number.isFinite(x + y)) {
        valid = false;
        continue;
      }
      if (valid) c.lineTo(x, y);
      else c.moveTo(x, y);
      valid = true;
    }
    if (fill) {
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    }
    if (width > 0) {
      c.lineWidth = width;
      c.strokeStyle = color;
      if (dash) c.setLineDash([6, 5]);
      c.stroke();
      if (dash) c.setLineDash([]);
    }
  }
  line(a: Point, b: Point, color = ink, width = 2, dash = false) {
    this.path([a, b], color, width, dash);
  }
  infinite(a: Point, d: Point, color = blue, width = 2.8, dash = false) {
    const r =
      ((Math.max(
        Math.abs(this.xmin),
        Math.abs(this.xmax),
        Math.abs(this.ymin),
        Math.abs(this.ymax),
      ) +
        Math.hypot(...a) +
        1) *
        2) /
      (Math.hypot(...d) || 1);
    this.line(add(a, scale(d, -r)), add(a, scale(d, r)), color, width, dash);
  }
  polygon(q: Point[], color = teal, fill = color + "24", width = 1.6) {
    this.path(q, color, width, false, fill);
  }
  rect(a: Point, b: Point, color: string, fill = color + "20", width = 1) {
    this.polygon([a, [b[0], a[1]], b, [a[0], b[1]]], color, fill, width);
  }
  param(
    f: (x: number) => Point,
    u = 0,
    v = tau,
    color = blue,
    width = 3,
    dash = false,
    n = 240,
  ) {
    this.path(
      Array.from({ length: n + 1 }, (_, i) => f(u + ((v - u) * i) / n)),
      color,
      width,
      dash,
    );
  }
  curve(
    f: (x: number) => number,
    color = blue,
    l = this.xmin,
    r = this.xmax,
    dash = false,
    width = 3,
  ) {
    const a = Math.max(l, this.xmin),
      b = Math.min(r, this.xmax);
    if (a >= b) return;
    this.param(
      (x) => [x, f(x)],
      a,
      b,
      color,
      width,
      dash,
      Math.min(1100, Math.max(120, Math.ceil((b - a) * this.sx))),
    );
  }
  arrow(a: Point, b: Point, color = blue, label?: string, width = 3) {
    const [ax, ay] = this.xy(a),
      [bx, by] = this.xy(b),
      r = Math.atan2(by - ay, bx - ax);
    this.line(a, b, color, width);
    if (Math.hypot(ax - bx, ay - by) > 6) {
      const p = (t: number) =>
        this.world(bx - 12 * Math.cos(r + t), by - 12 * Math.sin(r + t));
      this.polygon([p(-0.38), b, p(0.38)], color, color);
    }
    this.markers.push([bx, by]);
    if (label) this.tag(b, label, color);
  }
  guides([x, y]: Point, color = ice) {
    this.path(
      [
        [0, y],
        [x, y],
        [x, 0],
      ],
      color,
      1.5,
      true,
    );
  }
  dot(p: Point, color = amber, label?: string, open = false, r = 5) {
    const c = this.ctx,
      [x, y] = this.xy(p);
    if (!Number.isFinite(x + y)) return;
    c.beginPath();
    this.markers.push([x, y]);
    c.arc(x, y, r + 4, 0, tau);
    c.fillStyle = color + "28";
    c.fill();
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fillStyle = open ? "#f6fcff" : color;
    c.fill();
    c.strokeStyle = open ? color : "#ffffff";
    c.lineWidth = open ? 2.6 : 2;
    c.stroke();
    if (label) this.tag(p, label, color);
  }
  tag(p: Point, text: string, color = ink) {
    const [x, y] = this.xy(p);
    if (x >= 0 && x <= this.w && y >= 0 && y <= this.h)
      this.tags.push({ x, y, text: this.t(text), color });
  }
  finish() {
    const { ctx: c, w, h } = this;
    c.font =
      (w < 440 ? 11 : 13) + 'px "Minecraft Rus","NeuroMath UA",monospace';
    c.textBaseline = "middle";
    c.textAlign = "center";
    const taken: number[][] = [];
    for (const { x, y, text, color } of this.tags) {
      const half = (c.measureText(text).width + 15) / 2;
      const x0 = clamp(x, half + 3, w - half - 3);
      for (const [a, b] of [
        [x0, y - 23],
        [x0, y + 23],
        [x + half + 12, y],
        [x - half - 12, y],
        [x + half + 12, y + 22],
        [x - half - 12, y + 22],
        [x + half + 12, y - 22],
        [x - half - 12, y - 22],
        [x0, y - 46],
        [x0, y + 46],
      ]) {
        if (
          a - half < 1 ||
          a + half > w - 1 ||
          b < 12 ||
          b > h - 12 ||
          this.markers.some(
            ([px, py]) => Math.abs(a - px) < half + 9 && Math.abs(b - py) < 20,
          ) ||
          taken.some(
            ([l, t, r]) => a + half > l && a - half < r && Math.abs(t - b) < 25,
          )
        )
          continue;
        taken.push([a - half - 3, b, a + half + 3]);
        c.fillStyle = color;
        c.beginPath();
        c.roundRect(a - half, b - 11, 2 * half, 22, 3);
        c.fill();
        c.fillStyle = "white";
        c.fillText(text, a, b + 1);
        break;
      }
    }
  }
}
