export type Voxel = {
  x: number;
  y: number;
  z: number;
  s: number;
  shade: number;
  part: number;
  phase: number;
};
export const axonY = (x: number) =>
  214 + 26 * Math.sin((x - 248) * 0.0104) - 14 * Math.sin((x - 248) * 0.018);
export type Branch = { x: number; y: number; d: number }[];
export function anatomy(index: number, full: boolean, branches: Branch[] = []) {
  let seed = 123 + index * 9127;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const voxels: Voxel[] = [];
  const ox = full ? 248 : 202,
    oy = full ? 214 : 202;
  const put = (
    x: number,
    y: number,
    z: number,
    s: number,
    shade: number,
    part: number,
    phase: number,
  ) => {
    // Keep the terminal branches inside the soft mask on the map.
    if (!full) {
      const r = Math.hypot(x - ox, y - oy);
      if (r > 88) {
        const scale = (88 + 40 * Math.tanh((r - 88) / 40)) / r;
        x = ox + (x - ox) * scale;
        y = oy + (y - oy) * scale;
      }
    }
    voxels.push({
      x,
      y,
      z,
      s,
      shade: Math.min(15, Math.max(0, Math.floor(shade))),
      part,
      phase: full ? phase : Math.min(1, phase),
    });
  };
  function dendrite(
    x: number,
    y: number,
    z: number,
    a: number,
    length: number,
    w: number,
    level: number,
    part: number,
    distance = 0,
    startPhase = 0.1,
  ) {
    // A daughter starts at the exact phase of its fork. Reserve some travel
    // time for each remaining level so every terminal reaches phase 1.
    const startDistance = distance;
    const remaining = level === 2 ? 66 : level === 1 ? 24 : 0;
    const track: Branch = [];
    if (part === 3) {
      branches.push(track);
      track.push({ x, y, d: distance });
    }
    const dz = (rand() - 0.5) * 0.42;
    const count = Math.ceil(length / (level === 2 ? 4 : 2.7));
    let bend = (rand() - 0.5) * 0.15;
    for (let i = 0; i < count; i++) {
      const t = i / count;
      bend = bend * 0.8 + (rand() - 0.5) * 0.13;
      a += bend + (rand() - 0.5) * 0.21;
      let nx = Math.cos(a),
        ny = Math.sin(a);
      if (full && part === 3) nx = Math.abs(nx) * 0.91;
      if (full && part === 0 && x > 336) nx -= 0.23;
      if (full && y < 66) ny += Math.min(1.5, (66 - y) * 0.033);
      if (full && y > 365) ny -= Math.min(1.5, (y - 365) * 0.033);
      distance += (Math.hypot(nx, ny) * length) / count;
      x += (nx * length) / count;
      y += (ny * length) / count;
      z += (dz * length) / count;
      if (part === 3) track.push({ x, y, d: distance });
      const phase = full
        ? part === 3
          ? distance
          : x / 1170
        : startPhase +
          ((1 - startPhase) * (distance - startDistance)) /
            (length + remaining);
      const radius = w * (1 - t) ** 2;
      const n = Math.ceil(radius / 5);
      for (let j = -n; j <= n; j++) {
        const d = j * 3.6;
        if (Math.abs(d) > radius) continue;
        const s = level === 2 ? 5.6 : level === 1 ? 3.8 : 2.6;
        const zz = z + Math.sqrt(radius ** 2 - d ** 2) * 0.84;
        put(
          x - ny * d,
          y + nx * d,
          zz,
          s,
          5 + rand() * 6 - ny * 1.4 - nx * d * 0.42 + zz * 0.044,
          part,
          phase,
        );
      }
      if (rand() < 0.16) {
        const span = radius + rand() * 14;
        put(
          x + ny * span,
          y - nx * span,
          z + 8,
          2 + rand() * 2,
          rand() * 15,
          part,
          phase,
        );
      }
      if (
        level > 0 &&
        (i === Math.floor(count * 0.36) ||
          (full && i === Math.floor(count * 0.67)) ||
          i === count - 1)
      ) {
        const fork = (rand() < 0.5 ? 1 : -1) * (0.38 + rand() * 0.85);
        dendrite(
          x,
          y,
          z,
          a + fork,
          length * (0.33 + rand() * 0.39),
          radius * 0.29 + 2.3,
          level - 1,
          part,
          distance,
          phase,
        );
      }
    }
    if (full && part === 3) {
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++)
          put(x + i * 4, y + j * 4, z + 3, 4.6, 7 + (i - j) * 3, 3, distance);
    }
  }
  const count = full ? 14 : 9;
  for (let i = 0; i < count; i++) {
    const a = full
      ? 0.83 + (4.66 * i) / (count - 1)
      : (Math.PI * 2 * (i + rand() * 0.36)) / count;
    const r = full ? 52 : 31;
    dendrite(
      ox + Math.cos(a) * r * 0.65,
      oy + Math.sin(a) * r * 0.65,
      -rand() * 14,
      a,
      (full ? 106 : 54) + rand() * (full ? 51 : 44),
      full ? 19 + rand() * 16 : 10 + rand() * 10,
      2,
      0,
    );
  }
  if (full) {
    for (let x = 275; x <= 951; x += 4) {
      const t = (x - 371) / 111;
      const distance = Math.abs((t - Math.round(t)) * 111);
      const coat = x > 315 && x < 881 && distance < 45;
      const radius = coat
        ? 12 + 12 * Math.sqrt(1 - (distance / 45) ** 2)
        : x < 371
          ? 9 + 29 * Math.max(0, 1 - (x - 275) / 98)
          : 7;
      for (let h = -radius; h <= radius; h += 4.6) {
        const z = Math.sqrt(radius ** 2 - h * h);
        put(
          x,
          axonY(x) + h,
          z,
          5.7,
          (coat ? 9 : 3) +
            z * 0.23 -
            h * 0.28 +
            rand() * 3 -
            (distance > 39 ? 4 : 0),
          2,
          x / 1170,
        );
      }
    }
    for (let i = -3; i <= 3; i++)
      dendrite(934, axonY(934), 0, i * 0.355, 130 + rand() * 36, 10, 2, 3);
  }
  const r = full ? 66 : 38,
    s = full ? 7 : 5;
  for (let u = -r; u <= r; u += s)
    for (let v = -r; v <= r; v += s) {
      const a = Math.atan2(v, u),
        d = Math.hypot(u, v);
      const size =
        r * (1 + 0.09 * Math.sin(a * 5 + index) + 0.08 * Math.cos(a * 8));
      if (d > size) continue;
      const z = Math.sqrt(size ** 2 - d * d);
      const shade = ((z * 0.6 - v * 0.52 - u * 0.28) / r) * 11 + rand() * 5;
      put(ox + u, oy + v, z, s * 1.15, shade, 1, full ? 0.21 : d / 200);
    }
  return voxels.sort((a, b) => a.z - b.z);
}
const mapShapes = new Map<number, Voxel[]>();
export function mapCell(index: number) {
  const cached = mapShapes.get(index);
  if (cached) return cached;
  const shape = anatomy(index, false);
  if (mapShapes.size < 16) mapShapes.set(index, shape);
  return shape;
}
let cachedSheet: HTMLCanvasElement | ImageBitmap | undefined;
export function spriteSheet() {
  if (cachedSheet) return cachedSheet;
  // The atlas never changes. A bitmap avoids synchronizing a canvas
  // source for each of the thousands of voxel draws in a frame.
  const offscreen =
    typeof OffscreenCanvas !== "undefined" &&
    typeof OffscreenCanvas.prototype.transferToImageBitmap === "function"
      ? new OffscreenCanvas(32 * 18, 32)
      : undefined;
  const sheet = offscreen ?? document.createElement("canvas");
  sheet.width = 32 * 18;
  sheet.height = 32;
  const c = sheet.getContext("2d")!;
  for (let i = 0; i < 18; i++) {
    const tone = (add: number) =>
      "hsl(" +
      (i < 16 ? 214 : 197) +
      " " +
      (i < 16 ? 32 : 95) +
      "% " +
      Math.min(
        99,
        Math.max(6, (i < 16 ? 17 + i * 4.5 : i === 16 ? 53 : 77) + add),
      ) +
      "%)";
    c.fillStyle = tone(13);
    c.beginPath();
    c.moveTo(1, 8);
    c.lineTo(8, 1);
    c.lineTo(31, 1);
    c.lineTo(24, 8);
    c.fill();
    c.fillStyle = tone(-13);
    c.beginPath();
    c.moveTo(24, 8);
    c.lineTo(31, 1);
    c.lineTo(31, 24);
    c.lineTo(24, 31);
    c.fill();
    c.fillStyle = tone(0);
    c.fillRect(1, 8, 23, 23);
    c.translate(32, 0);
  }
  cachedSheet =
    sheet instanceof HTMLCanvasElement ? sheet : sheet.transferToImageBitmap();
  return cachedSheet;
}
