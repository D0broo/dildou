import { cameraPass } from "../app/motion";
import { usePrefs } from "../app/preferences";
import { outline, veins } from "./Puzzle";
import { layer, smooth } from "../app/motion";

const side = 38;
function cut(row: number, col: number) {
  const path = new Path2D();
  const sign = (a: number, b: number) =>
    Math.sin(a * 13 + b * 31) > 0 ? 1 : -1;
  const tabs = [
    sign(row, col),
    sign(col + 1, row + 9),
    -sign(row + 1, col),
    -sign(col, row + 9),
  ];
  path.moveTo(-19, -19);
  for (let i = 0; i < 4; i++) {
    const x = [1, 0, -1, 0][i],
      y = [0, 1, 0, -1][i];
    const point = (u: number, v: number): [number, number] => [
      x * u - y * (v - 19),
      y * u + x * (v - 19),
    ];
    const d = 7 * tabs[i];
    path.lineTo(...point(-5, 0));
    path.bezierCurveTo(...point(0, 0), ...point(-8, d), ...point(0, d));
    path.bezierCurveTo(...point(8, d), ...point(0, 0), ...point(5, 0));
    path.lineTo(...point(19, 0));
  }
  path.closePath();
  return path;
}

function surface(index: number, glyph: string) {
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = 900;
  const ink = sheet.getContext("2d")!;
  ink.scale(3, 3);
  const gradient = ink.createLinearGradient(40, 30, 260, 273);
  gradient.addColorStop(0, "#72bcf3");
  gradient.addColorStop(0.53, "#264b7b");
  gradient.addColorStop(1, "#0a1c35");
  const lines = veins(index).flatMap(({ line, fork }) => [
    new Path2D(line),
    new Path2D(fork),
  ]);
  ink.textAlign = "center";
  ink.font = "italic 78px Georgia";
  // Reuse the stationary surface while the pulses travel across it.
  const base = document.createElement("canvas");
  base.width = base.height = sheet.width;
  const bg = base.getContext("2d")!;
  bg.scale(3, 3);
  bg.fillStyle = gradient;
  bg.fillRect(0, 0, 300, 300);
  bg.fillStyle = "#cdedff99";
  for (let x = 0; x < 300; x += 19)
    for (let y = 0; y < 300; y += 19) bg.fillRect(x, y, 1.45, 1.45);
  bg.fillStyle = "#ffffff1a";
  bg.fill(new Path2D("M0 0H300L0 174ZM300 110L20 300H300Z"));
  return (time: number, split: number) => {
    ink.drawImage(base, 0, 0, 300, 300);
    for (const [i, path] of lines.entries()) {
      ink.strokeStyle = i % 2 ? "#92ddffa1" : "#b4eeffe6";
      ink.lineWidth = i % 2 ? 0.66 : 1;
      ink.stroke(path);
      ink.setLineDash([9, 72]);
      ink.lineDashOffset = -(
        time * 218 +
        Math.floor(i / 2) * 33 -
        (i % 2) * 51
      );
      ink.strokeStyle = "#32ceff";
      ink.lineWidth = 3;
      ink.stroke(path);
      ink.strokeStyle = "white";
      ink.lineWidth = 1.4;
      ink.stroke(path);
      ink.setLineDash([]);
    }
    ink.globalAlpha = 1 - split;
    ink.strokeStyle = "#264b7b";
    ink.lineWidth = 8;
    ink.strokeText(glyph, 150, 173);
    ink.fillStyle = "#fff";
    ink.fillText(glyph, 150, 173);
    ink.globalAlpha = 1;
    return sheet;
  };
}

export function fracture(index: number, glyph: string, box: DOMRect) {
  const { c, w, h, canvas } = layer("fracture");
  const image = surface(index, glyph);
  const shape = new Path2D(outline(index));
  const pieces: {
    x: number;
    y: number;
    shape: Path2D;
    spin: number;
    z: number;
    phase: number;
  }[] = [];
  const ratio = c.getTransform().a;
  for (let row = -4; row < 4; row++)
    for (let col = -4; col < 4; col++) {
      const x = (col + 0.5) * side,
        y = (row + 0.5) * side;
      if (
        ![0, 14, -14].some((i) =>
          [0, 14, -14].some((j) =>
            c.isPointInPath(
              shape,
              (150 + x + i) * ratio,
              (150 + y + j) * ratio,
            ),
          ),
        )
      )
        continue;
      const k = 8 * row + col;
      pieces.push({
        x,
        y,
        shape: cut(row, col),
        spin: Math.sin(24 * k),
        z: Math.cos(k * 2.46),
        phase: Math.abs(Math.sin(k * 54.5)),
      });
    }
  const parents = pieces.map((piece, i) => {
    const innerX =
      piece.x > 19 ? piece.x - side : piece.x < -19 ? piece.x + side : piece.x;
    const innerY =
      piece.y > 19 ? piece.y - side : piece.y < -19 ? piece.y + side : piece.y;
    const atCenter = innerX === piece.x && innerY === piece.y;
    const tx = atCenter ? -piece.y : innerX,
      ty = atCenter ? piece.x : innerY;
    const parent = pieces.findIndex(
      (other) => other.x === tx && other.y === ty,
    );
    return parent < 0 ? i : parent;
  });
  const moving = pieces.map((p) => ({
    ...p,
    distance: Math.hypot(p.x, p.y),
    tx: 0,
    ty: 0,
    size: 1,
    angle: 0,
    visible: true,
  }));
  const initialAngle = -0.075;
  const startWidth = box.width;
  const x0 = box.x + box.width / 2,
    y0 = box.y + box.height / 2;
  const focus = Math.min(w * 0.96, h * 0.92);
  const lens = cameraPass(c, w, h);
  const { night, effects } = usePrefs.getState(),
    power = effects / 75;
  function draw(t: number) {
    const center = smooth(0.03, 0.41, t);
    const split = smooth(0.19, 0.61, t);
    const rush = Math.pow(smooth(0.5, 1.06, t), 2);
    const scale =
      (startWidth +
        (focus - startWidth) * smooth(0, 0.56, t) +
        focus * (0.3 * split + (1.7 + 0.9 * power) * rush)) /
      300;
    c.clearRect(0, 0, w, h);
    c.save();
    c.fillStyle = night ? "#08182d" : "#fbfdff";
    c.globalAlpha = smooth(0.03, 0.68, t);
    c.fillRect(0, 0, w, h);
    lens(x0 + (w / 2 - x0) * center, y0 + (h / 2 - y0) * center, t);
    c.translate(x0 + (w / 2 - x0) * center, y0 + (h / 2 - y0) * center);
    c.scale(scale, scale);
    c.rotate(initialAngle * (1 - center));
    c.translate(0, -10 * (1 - center));
    const alpha = smooth(0, 0.085, t) * (1 - smooth(0.79, 1, t));
    if (t < 0.19) {
      c.globalAlpha = alpha;
      c.translate(-150, -150);
      c.translate(0, 14 - 9.5 * smooth(0, 0.19, t));
      c.fillStyle = "#274a71";
      c.fill(shape);
      c.translate(0, -14 + 9.5 * smooth(0, 0.19, t));
      c.clip(shape);
      c.drawImage(image(t, 0), 0, 0, 300, 300);
      c.lineWidth = 3;
      c.strokeStyle = "#fff";
      c.stroke(shape);
      c.restore();
      return;
    }
    let visible = false;
    for (const p of moving) {
      const breakaway = smooth(0.18 + p.phase * 0.12, 0.6 + p.phase * 0.11, t);
      const drift =
        1 +
        breakaway * (0.25 + 0.2 * p.phase) +
        rush * (0.5 + 125 / p.distance);
      p.tx = p.x * drift;
      p.ty = p.y * drift;
      p.angle = p.spin * (breakaway * 0.16 + rush * 0.92);
      p.size = 1 + p.z * (breakaway * 0.14 + rush * 0.28);
      const margin = 32 * p.size;
      p.visible =
        center < 1 ||
        (Math.abs(p.tx) <= w / (2 * scale) + margin &&
          Math.abs(p.ty) <= h / (2 * scale) + margin);
      visible ||= p.visible;
    }
    if (!visible) {
      c.restore();
      return;
    }
    const linkAlpha = alpha * split * (1 - smooth(0.59, 0.81, t));
    c.globalAlpha = linkAlpha;
    for (const [i, p] of moving.entries()) {
      if (!linkAlpha || !p.visible) continue;
      const link = new Path2D();
      const parent = moving[parents[i]];
      const dx = p.tx - parent.tx,
        dy = p.ty - parent.ty;
      link.moveTo(parent.tx, parent.ty);
      link.bezierCurveTo(
        parent.tx + dx * 0.42 + p.spin * 13,
        parent.ty + dy * 0.3,
        parent.tx + dx * 0.64,
        parent.ty + dy * 0.75 - p.z * 15,
        p.tx,
        p.ty,
      );
      c.strokeStyle = "#489ddd9c";
      c.lineWidth = 0.6;
      c.stroke(link);
      c.setLineDash([3, 39]);
      c.lineDashOffset = -t * 160 - p.phase * 25;
      c.lineWidth = 1.4;
      c.strokeStyle = "#00c8fc";
      c.stroke(link);
      c.setLineDash([]);
    }
    const sheet = image(t, smooth(0.26, 0.55, t));
    c.globalAlpha = alpha;
    for (const p of moving) {
      if (!p.visible) continue;
      c.save();
      c.translate(p.tx, p.ty);
      c.rotate(p.angle);
      c.scale(p.size, p.size);
      c.translate(0, 4.5);
      c.clip(p.shape);
      c.translate(-150 - p.x, -150 - p.y);
      c.fillStyle = "#183957";
      c.fill(shape);
      c.restore();
    }
    for (const p of moving) {
      if (!p.visible) continue;
      c.save();
      c.translate(p.tx, p.ty);
      c.rotate(p.angle);
      c.scale(p.size, p.size);
      const u = 150 + p.x,
        v = 150 + p.y;
      c.clip(p.shape);
      c.translate(-u, -v);
      c.clip(shape);
      c.drawImage(
        sheet,
        (u - 27) * 3,
        (v - 27) * 3,
        162,
        162,
        u - 27,
        v - 27,
        54,
        54,
      );
      c.lineWidth = 2;
      c.strokeStyle = "#fff";
      c.stroke(shape);
      c.translate(u, v);
      c.lineWidth = 1.25;
      c.strokeStyle = "rgba(217,249,255," + split + ")";
      c.stroke(p.shape);
      c.globalAlpha = alpha * split;
      c.rotate(p.phase * 5);
      c.strokeStyle = "#9ae8ff";
      c.lineWidth = 0.65;
      c.beginPath();
      c.moveTo(-21, 8);
      c.quadraticCurveTo(-11, -3, 0, 0);
      c.quadraticCurveTo(8, 3, 21, -8);
      c.moveTo(0, 0);
      c.quadraticCurveTo(8, 0, 11, 21);
      c.stroke();
      const pulse = (1 + Math.sin(p.phase * 19 - t * 23)) * 0.5;
      c.fillStyle = "#15caff80";
      c.fillRect(-3, -3, 6, 6);
      c.fillStyle = "#ffffff";
      const r = 1.2 + pulse;
      c.fillRect(-r, -r, r * 2, r * 2);
      c.restore();
    }
    c.restore();
  }
  return { draw, remove: () => canvas.remove() };
}
